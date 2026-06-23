# Setup DynamoDB Credentials

## Quick Setup Guide

### Step 1: Get Your AWS Credentials

You need AWS Access Keys to connect to DynamoDB. Here's how to get them:

1. **Go to AWS Console** → **IAM** → **Users**
2. **Find your user** (or create a new one for the app)
3. Click on the user → **"Security credentials"** tab
4. Scroll to **"Access keys"** section
5. Click **"Create access key"**
6. Choose **"Local code"** or **"Application running outside AWS"**
7. **IMPORTANT**: Copy both:
   - **Access Key ID** (starts with `AKIA...`)
   - **Secret Access Key** (long string - you can only see it once!)

### Step 2: Create/Update Your .env File

In your project root, create or edit `.env` file:

```env
# Environment (dev or prod)
VITE_ENVIRONMENT=dev

# AWS Region (where your DynamoDB tables are)
VITE_AWS_REGION=us-east-1

# AWS Credentials (paste your keys here)
VITE_AWS_ACCESS_KEY_ID=AKIAXXXXXXXXXXXXXXXX
VITE_AWS_SECRET_ACCESS_KEY=your-secret-access-key-here
```

**Important Notes:**
- Replace `AKIAXXXXXXXXXXXXXXXX` with your actual Access Key ID
- Replace `your-secret-access-key-here` with your actual Secret Access Key
- No quotes needed around the values
- No spaces around the `=` sign

### Step 3: Verify Your IAM User Has Permissions

Your IAM user needs DynamoDB permissions:

1. Go to **IAM** → **Users** → Your user
2. Click **"Permissions"** tab
3. Make sure you have one of these:
   - **"AmazonDynamoDBFullAccess"** (easiest for dev)
   - OR a custom policy with DynamoDB permissions

If you don't have permissions:
1. Click **"Add permissions"** → **"Attach policies directly"**
2. Search for **"AmazonDynamoDBFullAccess"**
3. Select it and click **"Next"** → **"Add permissions"**

### Step 4: Restart Your Dev Server

After updating `.env`:

```bash
# Stop your current dev server (Ctrl+C)
# Then restart:
npm run dev
```

**Important:** Vite only reads `.env` files when the server starts, so you MUST restart!

### Step 5: Test It

Try creating a raw material. If you still get errors, check:

1. **Browser Console** (F12) - Look for credential warnings
2. **Terminal** - Check for any error messages
3. **Verify your .env file** - Make sure the variable names are exactly:
   - `VITE_AWS_ACCESS_KEY_ID`
   - `VITE_AWS_SECRET_ACCESS_KEY`
   - `VITE_AWS_REGION`

## Troubleshooting

### Error: "Credential is missing"

**Cause:** Your `.env` file is missing or credentials aren't being read.

**Fix:**
1. Make sure `.env` is in the project root (same folder as `package.json`)
2. Make sure variable names start with `VITE_`
3. Restart your dev server after changing `.env`
4. Check for typos in variable names

### Error: "InvalidClientTokenId"

**Cause:** Your Access Key ID is wrong or doesn't exist.

**Fix:**
1. Double-check you copied the Access Key ID correctly
2. Make sure there are no extra spaces
3. Create a new access key if needed

### Error: "SignatureDoesNotMatch"

**Cause:** Your Secret Access Key is wrong.

**Fix:**
1. Double-check you copied the Secret Access Key correctly
2. Make sure there are no extra spaces or line breaks
3. If you lost it, create a new access key pair

### Error: "AccessDeniedException"

**Cause:** Your IAM user doesn't have DynamoDB permissions.

**Fix:**
1. Go to IAM → Users → Your user → Permissions
2. Add "AmazonDynamoDBFullAccess" policy
3. Wait a minute for permissions to propagate

## Example .env File

Here's a complete example (replace with your actual values):

```env
VITE_ENVIRONMENT=dev
VITE_AWS_REGION=us-east-1
VITE_AWS_ACCESS_KEY_ID=AKIAXXXXXXXXXXXXXXXX
VITE_AWS_SECRET_ACCESS_KEY=your-secret-access-key-here
```

## Need Help?

If you're still having issues:
1. Check the browser console for detailed error messages
2. Verify your credentials work with AWS CLI: `aws sts get-caller-identity`
3. Make sure your DynamoDB tables exist (they should be named `dev_raw_materials`)

