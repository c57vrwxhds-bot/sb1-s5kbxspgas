# Quick Deploy Guide - 5 Minutes to Production

## Step 1: Environment Variables (2 min)

In Vercel Dashboard, add these:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://pbtdlektdgxvnzzseccv.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXTAUTH_SECRET=generate-random-32-char-string
NEXTAUTH_URL=https://your-app.vercel.app
XAI_API_KEY=xai-your-key-here
XAI_MODEL=grok-2-vision-1212
```

Generate NEXTAUTH_SECRET:
```bash
openssl rand -base64 32
```

## Step 2: Database Migrations (1 min)

In Supabase SQL Editor, run:

1. `supabase/migrations/20251029215058_create_users_and_chats_tables.sql`
2. `supabase/migrations/20251030034451_add_projects_table.sql`

## Step 3: Deploy (1 min)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

Or use Vercel Dashboard:
1. Import repository
2. Add environment variables
3. Click "Deploy"

## Step 4: Test (1 min)

```bash
# Test auth endpoint
curl https://your-app.vercel.app/api/auth/me

# Test AI endpoint
curl https://your-app.vercel.app/api/test-ai

# Open in browser
open https://your-app.vercel.app
```

## Done! 🎉

Your AI App Builder is live with:
- ✅ Secure authentication
- ✅ Optimized AI calls
- ✅ Production-ready security
- ✅ Error handling
- ✅ Performance caching

## First Steps After Deploy

1. **Register an account:** Go to `/chat` and create account
2. **Test AI generation:** Try "Build a simple landing page"
3. **Check deployment:** Verify code generation and deployment works
4. **Monitor logs:** Check Vercel dashboard for any errors

## Troubleshooting

**"API key missing" error:**
- Check environment variables in Vercel
- Redeploy after adding variables

**Authentication not working:**
- Verify NEXTAUTH_URL matches your domain
- Check NEXTAUTH_SECRET is set
- Clear browser cookies and try again

**Database errors:**
- Verify migrations ran successfully
- Check Supabase connection in dashboard
- Ensure RLS policies are active

## Support

- Check `PRODUCTION_READY.md` for detailed info
- Review `DEPLOYMENT_GUIDE.md` for troubleshooting
- Check Vercel logs for errors
- Review Supabase dashboard for database issues

## Costs

**Free Tier Usage:**
- Vercel: Free
- Supabase: Free (up to 500MB)
- xAI: Pay per use (~$0.05-$0.10 per session)

**Recommended for Production:**
- Vercel Pro: $20/month
- Supabase Pro: $25/month
- Redis (Optional): $5-10/month
- **Total: ~$50/month + xAI usage**

Ready to scale? See `PRODUCTION_READY.md` for optimization tips!
