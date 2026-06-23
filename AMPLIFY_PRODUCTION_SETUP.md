# AWS Amplify Production Setup

## Required Environment Variables

Add these to AWS Amplify Console → Your App → Environment variables:

```
VITE_ENVIRONMENT = prod
VITE_AWS_REGION = us-east-1
VITE_AWS_ACCESS_KEY_ID = <your-prod-access-key>
VITE_AWS_SECRET_ACCESS_KEY = <your-prod-secret-key>
VITE_COGNITO_USER_POOL_ID = us-east-2_BhC4AIqmK
VITE_COGNITO_CLIENT_ID = 36pu16drbjbu029r6j9oec6vo4
VITE_COGNITO_DOMAIN = https://us-east-2bhc4aiqmk.auth.us-east-2.amazoncognito.com
VITE_COGNITO_REDIRECT_URI = https://main.d1th5lcc5fbta4.amplifyapp.com/auth/callback
VITE_COGNITO_SIGNOUT_REDIRECT_URI = https://main.d1th5lcc5fbta4.amplifyapp.com/

# NOTE: If you see redirect_mismatch errors, also add the CloudFront domain:
# VITE_COGNITO_REDIRECT_URI = https://d84l1y8p4kdic.cloudfront.net/auth/callback
# VITE_COGNITO_SIGNOUT_REDIRECT_URI = https://d84l1y8p4kdic.cloudfront.net/
VITE_COGNITO_REGION = us-east-2
```

## Cognito App Client Configuration

### Allowed Callback URLs:
- `http://localhost:5173/auth/callback` (local dev)
- `https://main.d1th5lcc5fbta4.amplifyapp.com/auth/callback` (production - Amplify domain)
- `https://d84l1y8p4kdic.cloudfront.net/auth/callback` (production - CloudFront domain, if used)

### Allowed Sign-out URLs:
- `http://localhost:5173/` (local dev)
- `https://main.d1th5lcc5fbta4.amplifyapp.com/` (production - Amplify domain)
- `https://d84l1y8p4kdic.cloudfront.net/` (production - CloudFront domain, if used)

## Steps to Configure

1. **AWS Amplify Console:**
   - Go to your app → Environment variables
   - Click "Manage variables"
   - Add all variables listed above
   - Click "Save"
   - Amplify will automatically redeploy

2. **AWS Cognito Console:**
   - Go to Cognito → User Pools → `us-east-2_BhC4AIqmK`
   - App integration → App clients → `36pu16drbjbu029r6j9oec6vo4`
   - Scroll to "Hosted UI" section
   - Add production callback URLs
   - Save changes

3. **Verify:**
   - After redeploy, visit your production URL
   - Click "Sign In with AWS Cognito"
   - Should redirect to Cognito Hosted UI
   - After sign-in, should redirect back to your app

