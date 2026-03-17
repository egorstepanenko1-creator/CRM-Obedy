# Nginx production config

1. Replace `example.com` in `nginx.conf` with your domain (e.g. `api.yourdomain.ru`, `app.yourdomain.ru`, `n8n.yourdomain.ru`).
2. Obtain SSL certificates (e.g. Let's Encrypt with certbot):
   ```bash
   certbot certonly --standalone -d api.yourdomain.ru -d app.yourdomain.ru -d n8n.yourdomain.ru
   ```
3. Copy certs into `deploy/nginx/ssl/`:
   - `fullchain.pem`
   - `privkey.pem`
4. If you start without SSL first: use `nginx.conf.http-only` (see below) or comment out the `return 301` and the 443 server blocks and use port 80 only for a quick test.
