# Khovhe Yavhimbi

Django project for the Khovhe Yavhimbi website. The existing homepage, packages, hiking, and quote pages are Django templates. Shared navigation and footer content live in `templates/partials/`; CSS, JavaScript, and images are served from `assets/`.

## Run locally

Use Python 3.10 or later:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Open `http://127.0.0.1:8000/`. The pages are also available at `/about.html`, `/packages.html`, `/hiking.html`, `/picnics.html`, and `/request-quote.html`.

## Quote request email

In development, submitted requests are printed to the runserver console. To send them through an SMTP provider, set these environment variables before starting Django:

```powershell
$env:EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
$env:EMAIL_HOST = "smtp.example.com"
$env:EMAIL_PORT = "587"
$env:EMAIL_USE_TLS = "true"
$env:EMAIL_HOST_USER = "verified-sender@example.com"
$env:EMAIL_HOST_PASSWORD = "your-provider-app-password"
$env:DEFAULT_FROM_EMAIL = "verified-sender@example.com"
$env:OWNER_EMAIL = "musiiwar@icloud.com"
```

Use an SMTP provider and sender address verified for your account. Keep passwords and `DJANGO_SECRET_KEY` in environment variables or your hosting provider's secret store; never put them in templates or JavaScript. For production, also set `DJANGO_DEBUG=false` and `DJANGO_ALLOWED_HOSTS` to your domain.

The quote form validates submissions on the server and sends the owner an email with the visitor's email address as `Reply-To`. SMTP errors are logged and shown as an error instead of a success confirmation. The chosen package must match the service, and a hidden spam-trap field silently drops bot submissions.

The form lives in `templates/partials/quote-form.html` and is shared by the Packages and Request a Quote pages. All SVG icons live in `templates/partials/icons.html`.

## Production

Set these environment variables on the host:

- `DJANGO_DEBUG=false`
- `DJANGO_SECRET_KEY`: a long random value
- `DJANGO_ALLOWED_HOSTS`: for example `khovheyavhimbi.co.za,www.khovheyavhimbi.co.za`
- `DJANGO_CSRF_TRUSTED_ORIGINS`: for example `https://khovheyavhimbi.co.za,https://www.khovheyavhimbi.co.za`
- Optional: `DJANGO_HSTS_SECONDS` (default `3600`; raise once HTTPS is confirmed working), `DJANGO_SECURE_SSL_REDIRECT=false` if the host already redirects to HTTPS.

Run `python manage.py collectstatic --noinput` during deploy. With `DEBUG` off, WhiteNoise serves the compressed, cache-busted files from `STATIC_ROOT`, so no separate static file server is needed.

## About page photography

The About page uses the supplied tent, pool, trail and picnic photos. Better or additional photos would help in these sections:

- Meet the team: add owner/team portraits once names and roles are confirmed.
- The place: add clear photos of the swimming pool, braai area, hot-water toilet and shower, and electric gate.
- Trails and landmarks: add photos of the Meditation Area, Rock Flowing Water, Matalelani and encouraging trail signs.
- Gallery: add wider views of the mountains and string-light evenings if available.

## Content still to confirm

- Tent names, capacities, prices, and inclusions.
- Trail distances, durations, and difficulty.
- Physical address, Facebook link, group-size maximum, and booking policies.
- About page owner story, team names/roles/bios, directions, opening or check-in times, and confirmed trail details.
- Service inclusions, FAQ answers, and other `To be specified` content.
