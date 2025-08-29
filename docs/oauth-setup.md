# OAuth Authentication Setup Guide

This guide explains how to configure GitHub and Google OAuth authentication for the awesome-dashboard application.

## Overview

The application supports three authentication methods:

1. Email/Password authentication (built-in Supabase)
2. GitHub OAuth
3. Google OAuth

## Prerequisites

- Supabase project set up and configured
- Environment variables configured (`.env` file)
- Application running on `http://localhost:3000` for development

## 1. Supabase Configuration

### Step 1: Access Authentication Settings

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** > **Providers**
3. You'll see a list of available OAuth providers

### Step 2: Configure Site URL

1. Go to **Authentication** > **URL Configuration**
2. Set **Site URL** to: `http://localhost:3000` (for development)
3. Add **Redirect URLs**:
   - `http://localhost:3000/dashboard`
   - `http://localhost:3000/auth/callback` (optional fallback)

## 2. GitHub OAuth Setup

### Step 1: Create GitHub OAuth App

1. Go to GitHub.com and sign in
2. Navigate to **Settings** > **Developer settings** > **OAuth Apps**
3. Click **New OAuth App**
4. Fill in the details:
   - **Application name**: `Awesome Dashboard (Dev)`
   - **Homepage URL**: `http://localhost:3000`
   - **Authorization callback URL**: `https://[your-project].supabase.co/auth/v1/callback`
   - **Application description**: Optional description

### Step 2: Get Credentials

1. After creating the app, note down:
   - **Client ID**
   - **Client Secret** (generate if not visible)

### Step 3: Configure in Supabase

1. Go back to Supabase Dashboard > **Authentication** > **Providers**
2. Find **GitHub** and toggle it on
3. Enter:
   - **Client ID**: From GitHub OAuth app
   - **Client Secret**: From GitHub OAuth app
4. Save the configuration

## 3. Google OAuth Setup

### Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable the **Google+ API** (if not already enabled)

### Step 2: Configure OAuth Consent Screen

1. Go to **APIs & Services** > **OAuth consent screen**
2. Choose **External** user type (for testing)
3. Fill in required information:
   - **App name**: `Awesome Dashboard`
   - **User support email**: Your email
   - **Developer contact information**: Your email
4. Add scopes (optional): `email`, `profile`, `openid`
5. Add test users if needed

### Step 3: Create OAuth Credentials

1. Go to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **OAuth client ID**
3. Choose **Web application**
4. Configure:
   - **Name**: `Awesome Dashboard Web Client`
   - **Authorized JavaScript origins**: `http://localhost:3000`
   - **Authorized redirect URIs**: `https://[your-project].supabase.co/auth/v1/callback`

### Step 4: Get Credentials

1. After creating, note down:
   - **Client ID**
   - **Client Secret**

### Step 5: Configure in Supabase

1. Go to Supabase Dashboard > **Authentication** > **Providers**
2. Find **Google** and toggle it on
3. Enter:
   - **Client ID**: From Google OAuth client
   - **Client Secret**: From Google OAuth client
4. Save the configuration

## 4. Testing OAuth Integration

### Test GitHub OAuth

1. Start your development server: `pnpm dev`
2. Navigate to login page: `http://localhost:3000/auth/login`
3. Click "Continue with GitHub"
4. You should be redirected to GitHub for authorization
5. After approval, you'll be redirected back to `/dashboard`

### Test Google OAuth

1. On the same login page, click "Continue with Google"
2. You should be redirected to Google for authorization
3. After approval, you'll be redirected back to `/dashboard`

## 5. Production Configuration

### For Production Deployment:

1. **Update OAuth Apps**:
   - GitHub: Update Homepage URL and callback URL to production domain
   - Google: Update authorized origins and redirect URIs to production domain

2. **Update Supabase**:
   - Update Site URL to production domain
   - Update Redirect URLs to production URLs

3. **Environment Variables**:
   - No additional env vars needed (OAuth is configured in Supabase dashboard)

## 6. Troubleshooting

### Common Issues:

1. **"Invalid redirect_uri" error**:
   - Check that callback URLs match exactly in OAuth app settings
   - Ensure URLs use `https` for production

2. **"Access denied" error**:
   - Verify OAuth app is properly configured
   - Check that client ID/secret are correctly entered in Supabase

3. **OAuth popup blocked**:
   - Ensure popups are allowed in browser settings
   - The application handles this error gracefully

4. **User not redirected after OAuth**:
   - Check Site URL configuration in Supabase
   - Verify redirect URLs are properly configured

### Debug Steps:

1. Check browser console for any JavaScript errors
2. Verify Supabase project URL and keys in environment variables
3. Test OAuth flow in an incognito/private browser window
4. Check Supabase logs for authentication events

## 7. Security Considerations

1. **Client Secrets**: Never expose client secrets in client-side code (they're stored securely in Supabase)
2. **HTTPS**: Always use HTTPS in production for OAuth callbacks
3. **Redirect URLs**: Keep redirect URL list minimal and specific
4. **Scopes**: Only request necessary permissions from OAuth providers

## Component Usage

The OAuth functionality is implemented in:

- `app/components/auth/OAuthButtons.tsx` - Reusable OAuth buttons
- `app/contexts/AuthContext.tsx` - OAuth authentication logic
- `app/types/auth.ts` - OAuth types and error handling

OAuth buttons are automatically included in both login and register forms.
