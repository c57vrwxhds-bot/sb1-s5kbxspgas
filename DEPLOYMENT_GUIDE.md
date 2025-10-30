# AI App Builder - Deployment & Setup Guide

## Overview

The AI App Builder with user-intervention breakpoints is ready for deployment. This guide covers setup, configuration, and troubleshooting.

## Prerequisites

- Node.js 18+ installed
- Supabase account with a project created
- xAI API key (from x.ai)
- Optional: Redis instance for production session storage

## Environment Setup

### 1. Database Configuration

Apply all migrations to your Supabase database:

```bash
# Migrations are in: supabase/migrations/
# They will be auto-applied if you're using Supabase CLI
# Or apply manually through the Supabase Dashboard SQL Editor
```

**Important Migrations:**
- `20251029215058_create_users_and_chats_tables.sql` - Creates core tables
- `20251029215432_update_rls_policies_for_nextauth.sql` - Updates RLS for auth
- `20251029222115_allow_anon_access_for_nextauth.sql` - **CRITICAL** - Allows NextAuth integration

### 2. Environment Variables

Update `.env` with your actual values:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# NextAuth Configuration
NEXTAUTH_SECRET=your-random-secret-minimum-32-characters
NEXTAUTH_URL=https://your-domain.com

# xAI Configuration
XAI_API_KEY=xai-your-api-key-here
XAI_MODEL=grok-2-vision-1212

# Redis Configuration (Optional - uses in-memory fallback if not set)
REDIS_URL=redis://localhost:6379
```

### 3. Install Dependencies

```bash
npm install
```

## Build & Deploy

### Development

```bash
npm run dev
```

Visit `http://localhost:3000` and create an account.

### Production Build

```bash
npm run build
npm run start
```

### Deploy to Vercel

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

**Vercel Environment Variables:**
- Add all variables from `.env`
- Ensure `NEXTAUTH_URL` matches your deployment URL
- Generate a new `NEXTAUTH_SECRET` for production

## Authentication Setup

### Creating Your First User

1. Navigate to `/auth/signup`
2. Enter email and password
3. Click "Sign Up"
4. You'll be redirected to sign in
5. Sign in with your credentials
6. Access granted to `/chat`

### Troubleshooting Auth Issues

**Problem: Login redirects back to signin page**

**Solution:**
1. Ensure latest migration is applied:
   ```sql
   -- Check if policies exist
   SELECT * FROM pg_policies WHERE tablename IN ('users', 'chat_sessions', 'messages');
   ```

2. Verify Supabase client uses anon key (not service key)

3. Check NextAuth session:
   ```javascript
   // In browser console on /chat page
   console.log(await fetch('/api/auth/session').then(r => r.json()));
   ```

**Problem: Database permissions errors**

**Solution:**
Apply the latest migration that allows anon access:
```sql
-- Run: supabase/migrations/20251029222115_allow_anon_access_for_nextauth.sql
```

## Feature Configuration

### Enable Breakpoints

1. Sign in and navigate to `/chat`
2. Select **"Full Chain"** mode from the mode selector
3. Toggle **"Enable Breakpoints"** switch to ON
4. Submit a prompt to test breakpoints

### Configure Redis (Optional)

For production session persistence:

```env
REDIS_URL=redis://your-redis-host:6379
# Or for Redis Cloud:
REDIS_URL=rediss://:password@host:port
```

**Without Redis:**
- System uses in-memory storage
- Sessions persist during server uptime only
- Breakpoints work but won't survive server restarts

## Testing the System

### 1. Basic Chat Test

```
Prompt: "Create a simple counter component in React"
Expected: Supervisor plans, Builder generates code
```

### 2. Breakpoint Test

```
1. Enable breakpoints
2. Prompt: "Create a todo list with add/delete functionality"
3. Verify modal appears after Supervisor planning
4. Click "Approve" to continue
5. Verify modal appears after Builder generation
6. Click "Edit" and modify code
7. Click "Save Edits"
8. Verify edits are applied to subsequent iterations
```

### 3. Security Test

```
1. Trigger any breakpoint
2. Click "Edit"
3. Enter: <script>alert('XSS')</script>
4. Save edits
5. Verify tags are stripped (only text remains)
```

## API Endpoints Reference

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/[...nextauth]` - NextAuth handler
- `GET /api/auth/session` - Current session

### Chat Operations
- `GET /api/chat/sessions` - List user's chat sessions
- `POST /api/chat/sessions` - Create new session
- `PATCH /api/chat/sessions/[id]` - Update session
- `GET /api/chat/messages` - Get messages for session
- `POST /api/chat/messages` - Create message
- `POST /api/chat/prompt` - AI orchestration endpoint

### Breakpoint Operations
- `GET /api/breakpoint?id={id}` - Get breakpoint status
- `POST /api/breakpoint` - Resolve breakpoint (approve/edit/abort)
- `POST /api/breakpoint/toggle` - Enable/disable breakpoints

## System Architecture

### Authentication Flow

```
User → Signin Page → NextAuth → JWT Token → Protected Routes
                                    ↓
                            API Routes Check Session
                                    ↓
                            Supabase Operations (anon key)
```

### Orchestration Flow

```
User Prompt → Supervisor AI → [Breakpoint?] → Builder AI → [Breakpoint?]
                                                    ↓
                                            Code Review → [Breakpoint?]
                                                    ↓
                                            Iterate (max 3x) or Complete
```

### Breakpoint Flow

```
AI Stage Complete → Create Breakpoint → Store in Redis
                          ↓
                    Frontend Polls Breakpoint
                          ↓
                    Show Modal → User Action
                          ↓
         Approve: Continue | Edit: Update & Continue | Abort: Stop
```

## Performance Optimization

### Redis Configuration

For high-traffic production:

```javascript
// lib/redis.ts already configured with:
maxRetriesPerRequest: 3
enableReadyCheck: true
lazyConnect: true
```

### Breakpoint Polling

Default: 1 second interval
To adjust: Edit `app/chat/page.tsx`:

```javascript
// Change polling frequency
breakpointCheckInterval.current = setInterval(checkForBreakpoint, 2000); // 2 seconds
```

## Security Checklist

✅ Input sanitization with DOMPurify
✅ Server-side validation
✅ CSRF protection via NextAuth
✅ SQL injection prevention via Supabase client
✅ XSS prevention through React
✅ Session-based auth with JWT
✅ HTTPS required in production
✅ Environment secrets not committed

## Monitoring & Logs

### Check Application Logs

```bash
# Development
npm run dev
# Watch for console outputs

# Production (Vercel)
# Check Vercel dashboard > Logs
```

### Monitor Breakpoint Activity

```javascript
// Check Redis keys (if using Redis)
KEYS breakpoint:*
GET breakpoint:{id}

// Check session state
KEYS session:*
GET session:{sessionId}
```

## Common Issues

### Issue: "Module not found: Can't resolve 'react-modal'"

**Solution:**
```bash
rm -rf .next node_modules package-lock.json
npm install
npm run build
```

### Issue: Modal doesn't appear for breakpoints

**Checklist:**
1. ✅ Breakpoints toggle is ON
2. ✅ "Full Chain" mode selected
3. ✅ Browser console shows no errors
4. ✅ Session ID is valid

**Debug:**
```javascript
// In browser console
console.log('Session ID:', sessionStorage.getItem('sessionId'));
// Should show a valid UUID
```

### Issue: Edits not persisting

**Solution:**
1. Check Redis connection (if configured)
2. Verify API response:
   ```javascript
   // Network tab: Check POST /api/breakpoint response
   // Should return: { success: true, breakpoint: {...} }
   ```

### Issue: Monaco Editor not loading

**Solution:**
- Ensure stable internet connection (CDN dependency)
- Check browser compatibility (modern browsers only)
- Clear cache: `Ctrl + Shift + Delete`

## Upgrade Path

### Adding New AI Models

Edit `lib/xai.ts`:
```typescript
const model = options.model || process.env.XAI_MODEL || 'grok-3-latest';
```

### Extending Breakpoint Types

1. Update type in `lib/redis.ts`:
```typescript
type: 'supervisor-planning' | 'builder-generation' | 'code-review' | 'your-new-type'
```

2. Add breakpoint in orchestration flow
3. Update modal to handle new type

## Support

For issues or questions:
1. Check `BREAKPOINT_TESTING.md` for detailed testing guide
2. Review `XAI_INTEGRATION.md` for AI configuration
3. Check Supabase Dashboard > API Docs for database issues

## Version Info

- Next.js: 13.5.1
- React: 18.2.0
- Supabase Client: 2.58.0
- NextAuth: 4.24.13
- Monaco Editor: 4.7.0
- React Modal: Latest

## License

This is a development template. Customize for your needs.
