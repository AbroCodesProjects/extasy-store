# VPS product image storage

The API keeps the MySQL database on Symplax and sends product images to this VPS over SFTP. Nginx serves the files publicly over HTTPS. Uploads are resized to fit within 2000×2000 pixels and converted to WebP before being sent.

The configured image hostname is `image.abrocodes.name.ng`. It currently resolves to the VPS, but HTTP returns 404 and HTTPS presents the wrong certificate. Complete this setup before enabling remote uploads.

## 1. Create a restricted SFTP key

On the computer where you manage the store, generate a dedicated key in PowerShell:

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.ssh" | Out-Null
ssh-keygen -t ed25519 -N "" -f "$env:USERPROFILE\.ssh\extasy-media" -C "extasy-symplax-media"
Get-Content "$env:USERPROFILE\.ssh\extasy-media.pub"
```

Keep the private key (`extasy-media`, without `.pub`) private. Later, set its Base64 value as a Symplax secret:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$env:USERPROFILE\.ssh\extasy-media"))
```

Do not paste the private key or its Base64 value into chat.

## 2. Prepare the Ubuntu VPS

Run these commands in the VPS console:

```sh
sudo apt update
sudo apt install -y nginx openssh-server certbot python3-certbot-nginx
sudo useradd --system --create-home --home-dir /home/extasy-media --user-group --groups www-data --shell /bin/bash extasy-media
sudo install -d -o root -g root -m 755 /var/lib/extasy-media
sudo install -d -o extasy-media -g www-data -m 2750 /var/lib/extasy-media/products
sudo install -d -o extasy-media -g extasy-media -m 700 /home/extasy-media/.ssh
sudo install -o extasy-media -g extasy-media -m 600 /dev/null /home/extasy-media/.ssh/authorized_keys
```

Add the **public** key printed by the first PowerShell command:

```sh
echo 'PASTE_THE_SSH_ED25519_PUBLIC_KEY_HERE' | sudo tee -a /home/extasy-media/.ssh/authorized_keys
sudo chown extasy-media:extasy-media /home/extasy-media/.ssh/authorized_keys
sudo chmod 600 /home/extasy-media/.ssh/authorized_keys
```

Restrict this account to SFTP, jailed to the media directory:

```sh
sudo tee /etc/ssh/sshd_config.d/extasy-media.conf >/dev/null <<'EOF'
Match User extasy-media
    ChrootDirectory /var/lib/extasy-media
    ForceCommand internal-sftp -d /products
    AllowTcpForwarding no
    X11Forwarding no
    PermitTunnel no
    PermitTTY no
Match all
EOF
sudo sshd -t
sudo systemctl reload ssh
```

The chroot directory must remain owned by root and not be writable by the SFTP user; only its `products` directory is writable by that account.

Get the VPS host-key fingerprint to pin the API's SFTP connection:

```sh
sudo ssh-keygen -A
sudo awk '{print $2}' /etc/ssh/ssh_host_ed25519_key.pub | base64 -d | sha256sum | awk '{print $1}'
```

Copy the printed 64-character hexadecimal fingerprint into `MEDIA_SFTP_HOST_SHA256`.

## 3. Configure Nginx and HTTPS

Install the included Nginx site:

```sh
sudo cp /opt/extasy-store/server/vps-media/extasy-media.nginx.conf /etc/nginx/sites-available/extasy-media
if [ ! -e /etc/nginx/sites-enabled/extasy-media ]; then sudo ln -s /etc/nginx/sites-available/extasy-media /etc/nginx/sites-enabled/extasy-media; fi
sudo nginx -t
sudo systemctl reload nginx
```

Once HTTP reaches this site on port 80, issue a certificate for the image hostname:

```sh
sudo certbot --nginx -d image.abrocodes.name.ng
```

After setup, `https://image.abrocodes.name.ng/products/<filename>.webp` serves an image from `/var/lib/extasy-media/products`.

## 4. Configure the API in Symplax

Add these variables to the **API** service. Paste the private key's Base64 value only into the secret field:

```env
MEDIA_SFTP_HOST=image.abrocodes.name.ng
MEDIA_SFTP_PORT=22
MEDIA_SFTP_USERNAME=extasy-media
MEDIA_SFTP_PRIVATE_KEY_B64=base64_private_key_secret
MEDIA_SFTP_HOST_SHA256=64_character_vps_host_key_fingerprint
MEDIA_SFTP_REMOTE_DIR=/products
MEDIA_PUBLIC_URL=https://image.abrocodes.name.ng
```

Keep `UPLOAD_DIR=uploads` for temporary request files. Redeploy the API and frontend after deploying these source changes. The API requires Node.js 20.9 or newer.

## 5. Restore existing product photos

In Admin, edit the product, select the original files from `server/uploads/products`, and check **Replace existing photos with the selected files** before saving. The API converts the images to WebP, sends them to the VPS, and replaces the broken image references. For color-specific photos, assign each file to its matching color before saving.
