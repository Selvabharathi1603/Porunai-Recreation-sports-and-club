# Website image management

Open Super Admin > Website Management > Website Images.

What changed
- 194 existing image assets were imported into the managed_images PostgreSQL table.
- The image editor discovers image references from CMS sections, facility metadata, testimonial avatars and cafe catalog/gallery tables.
- Existing page-specific image editors continue working.
- Standard images, Next images, animated images, SVG image elements, background surfaces and video poster images use the shared resolver.
- Shared branding is managed by the same mechanism.
- Changing a source changes every use of that source. Usage lists identify the referencing components and discovered CMS fields.
- Existing source paths remain stable lookup keys and initial defaults. Saved replacements and visibility are controlled by the database.

Actions
1. Search or filter the page.
2. Open Edit image.
3. Upload a replacement, or enter an existing image URL.
4. Set the description and visibility.
5. Save changes.
6. Public tabs update on focus, immediately in the same browser where supported, or within 60 seconds.

Remove from website disables the managed image. It does not delete a potentially shared file from disk.
Physical deletion remains in Media Library. Enabled managed images now count as usage references so files still in use are protected.
A page-specific source change can select a different image. Matching Website Images overrides apply to that source.

Technical files
backend/src/config/managedImages.json
backend/src/routes/managedImages.ts
frontend/src/components/shared/ManagedMedia.tsx
frontend/src/components/admin/cms/WebsiteImages.tsx

Refresh inventory after adding new built-in image assets
From the repository root, run node backend/scripts/build-image-inventory.cjs.
Existing database overrides are preserved on startup.
For newly added CMS content, refresh Website Images to discover its image URLs.

Verification
- PostgreSQL inventory, protected admin APIs, replacement save, visibility changes, public responses and unsafe-URL rejection tested.
- Actual local image upload tested and test files cleaned up.
- Browser checks cover ordinary, Next, animated and SVG images, CSS background and video poster resolution.
- Editor checked at 360px and 1366px widths, including remove/save.
- Frontend and backend TypeScript and new component ESLint passed.
- Existing unrelated page lint errors are reported separately.

Deployment limitation
These are local code and database changes. The hosted website was not modified.
Missing original files still need replacement or transfer to the online persistent storage.
Image management does not host your local backend or transfer local uploads to Vercel.
Until registry data loads, existing component values remain a fallback so a temporary API failure does not blank every image.
Generated QR codes, text, vector drawing instructions and video playback sources are separate from content image selection.
