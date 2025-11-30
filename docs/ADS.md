# Ads & ad configuration

This template is set up so you can easily add ads to your Ghost-powered magazines
without touching the core orchestration logic.

## 1. Per-magazine `ad_config`

The `magazines` table now includes an `ad_config` column:

```sql
alter table magazines
  add column if not exists ad_config jsonb not null default '{}'::jsonb;
```

You can use this JSONB field to store arbitrary ad-related configuration, for example:

```json
{
  "provider": "adsense",
  "clientId": "ca-pub-XXXX",
  "slots": {
    "top": "1234567890",
    "inline": "0987654321"
  },
  "enabled": true
}
```

You can set this via any Postgres client, migrations, or an internal admin UI.

## 2. Public ad config endpoint

The app exposes a simple, read-only endpoint for the Ghost theme (or other frontends)
to fetch ad configuration for a magazine:

```http
GET /api/magazines/:magazineId/ad-config
```

Example response:

```json
{
  "magazineId": "poetry-journal",
  "adConfig": {
    "provider": "adsense",
    "clientId": "ca-pub-XXXX",
    "slots": {
      "top": "1234567890"
    },
    "enabled": true
  }
}
```

If the magazine is not found, it returns `404`. If no ad_config is set, it returns `{}`.

## 3. Using this in a Ghost theme

In your Ghost theme, you can have some client-side JavaScript that fetches this
configuration and mounts ad slots appropriately.

Example (very rough):

```html
<script>
  (async function () {
    try {
      const res = await fetch('https://control.yourdomain.com/api/magazines/poetry-journal/ad-config');
      if (!res.ok) return;
      const data = await res.json();
      const adConfig = data.adConfig || {};

      if (!adConfig.enabled) return;

      // Load provider script (e.g., Adsense or your own)
      // Initialize ad slots based on adConfig.slots
      console.log('Loaded ad config', adConfig);
    } catch (err) {
      console.error('Failed to load ad config', err);
    }
  })();
</script>
```

Depending on how you deploy, you may:

- Serve the app at a separate domain (e.g. `control.yourdomain.com`) and handle CORS, or
- Proxy the `/api` endpoint through the same domain as Ghost, to avoid cross-origin issues.

## 4. Flow recap

- You configure ads per magazine by setting `magazines.ad_config`.
- The app serves that config via `GET /api/magazines/:id/ad-config`.
- The Ghost theme (or any frontend) fetches the config and renders ad slots accordingly.
