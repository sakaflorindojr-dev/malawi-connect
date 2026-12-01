# Malawi Connect — Frontend MVP

A responsive, interactive front-end prototype for a Malawi-focused services and business discovery marketplace.

## Run locally

### Option 1: VS Code Live Server
1. Extract the ZIP file.
2. Open the `malawi-connect` folder in Visual Studio Code.
3. Install the **Live Server** extension if you do not already have it.
4. Right-click `index.html` and choose **Open with Live Server**.

### Option 2: Python local server
Open a terminal in this folder and run:

```bash
python -m http.server 5500
```

Then visit `http://localhost:5500`.

## Included functionality
- Responsive landing page and mobile navigation
- Search by keyword and location
- Category filters
- Sample service-provider cards with photos
- Save/favourite listings (browser local storage)
- Add a demo business listing (browser local storage)
- WhatsApp contact link for sample providers
- Animated reveal effects, floating cards and CSS 3D hero artwork
- Reduced-motion accessibility support

## Important: prototype limitations
This is a complete **front-end MVP prototype**, not a production marketplace backend. Sign-in, real user accounts, provider verification, server-side bookings, payments, admin permissions, and persistent multi-user data are not connected. Demo listings and favourites are stored only in the current browser using `localStorage`.

Before launching publicly, connect:
- A secure backend/API and PostgreSQL database
- Authentication and role-based authorization
- Server-side validation and rate limiting
- Image upload/storage (e.g. Cloudinary or Supabase Storage)
- Real booking, notification, review and moderation workflows
- A verified payment provider integration if taking payments
- Privacy policy, terms, backups, logging and security testing

## Images and fonts
The demo uses remote Unsplash image URLs and Google Fonts. Internet access is needed for those assets. Replace the sample images and sample business details with assets and listings you have permission to use.
