# RAO Site Overhaul

This copy is now an Eleventy site. The original PHP source folder remains untouched.

## Local Preview

```powershell
npm.cmd run dev
```

Public site:

```text
http://localhost:8090/
```

## Admin

```powershell
npm.cmd run admin
```

Admin:

```text
http://localhost:3340/admin
```

The admin edits:

```text
src/_data/site.json
```

## Images

Use the admin upload tool:

- `Profile / page image` uploads to `/images/uploads/...`
- `Gallery image` uploads to `/images/gallery/...`

After uploading gallery images, rebuild or keep the Eleventy dev server running so the gallery image list refreshes.
