# Quick Start: Using Deployment Features

## TL;DR

The AI App Builder now generates complete apps, validates them, and deploys to Vercel automatically!

## Quick Setup (5 minutes)

### 1. Get a Vercel Token (Optional but Recommended)

```bash
# Visit: https://vercel.com/account/tokens
# Click "Create Token"
# Copy the token
```

### 2. Add Token to `.env`

```bash
# Open .env and add:
VERCEL_TOKEN=your-token-here
```

### 3. Restart Dev Server

```bash
npm run dev
```

## Try It Now!

### Step 1: Open Chat

Navigate to http://localhost:3000

### Step 2: Enable Orchestration

Click "Show Orchestration" button at the top

### Step 3: Try This Prompt

```
Build a basic blog site with a homepage that shows a list of blog posts
```

### Step 4: Watch the Magic

You'll see:
- ✅ Supervisor creates a plan
- ✅ Builder generates all the code files
- ✅ Code review happens automatically
- ✅ Validation runs
- ✅ Deployment to Vercel (or download option)

### Step 5: View Your App

Click the "View Live App" button to see your generated app running on Vercel!

## What Gets Generated

Every app includes:

- ✅ Complete Next.js 13+ structure
- ✅ TypeScript configuration
- ✅ Responsive design
- ✅ Security headers
- ✅ Best practices
- ✅ Production-ready code

## No Vercel Token? No Problem!

If you don't set up Vercel:
- You'll get a "Download Project ZIP" button instead
- Download the ZIP
- Extract and run:
  ```bash
  npm install
  npm run dev
  ```

## Example Prompts to Try

1. **Landing Page:**
   ```
   Create a modern landing page for a SaaS product with hero, features, and pricing sections
   ```

2. **Portfolio:**
   ```
   Build a developer portfolio with projects showcase and contact form
   ```

3. **Dashboard:**
   ```
   Create an analytics dashboard with charts and data tables
   ```

4. **E-commerce:**
   ```
   Build a product catalog page with grid layout and filtering
   ```

## Troubleshooting

**Validation fails?**
- The Supervisor will automatically suggest fixes
- Builder regenerates the code
- This happens up to 3 times

**Deployment fails?**
- Check your Vercel token is correct
- Use the download option as backup

**No code generated?**
- Make your prompt more specific
- Try one of the example prompts above

## What's Next?

Once your app is deployed:
1. Visit the Vercel URL
2. Test all functionality
3. Customize the generated code
4. Deploy updates via Vercel CLI or dashboard

## Need Help?

See `DEPLOYMENT_FEATURES.md` for detailed documentation.
