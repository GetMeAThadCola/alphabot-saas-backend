# Deploy to AWS (Recommended for Scale)

## Architecture
- EC2 instance for Node.js server
- RDS PostgreSQL database
- Route 53 for domain
- Elastic IP for static IP

## Step 1: Create RDS Database

1. AWS Console → RDS → Create Database
2. Select PostgreSQL
3. DB instance identifier: `alphabot-db`
4. Master username: `postgres`
5. Master password: (create strong password)
6. DB instance class: `db.t3.micro` (free tier)
7. Storage: 20 GB gp2
8. Create

## Step 2: Create EC2 Instance

1. AWS Console → EC2 → Launch Instance
2. Ubuntu Server 22.04 LTS (free tier eligible)
3. Instance type: `t2.micro`
4. Create new security group:
   - SSH (port 22) from your IP
   - HTTP (port 80) from 0.0.0.0
   - HTTPS (port 443) from 0.0.0.0
5. Create key pair (save .pem file)
6. Launch

## Step 3: SSH into EC2

```bash
chmod 400 your-key.pem
ssh -i your-key.pem ubuntu@your-ec2-public-ip
```

## Step 4: Setup Node.js

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 (process manager)
sudo npm install -g pm2

# Clone your repository
git clone your-repo-url
cd alphabot-saas-backend
npm install
```

## Step 5: Configure Environment

```bash
nano .env
# Add your configuration
```

## Step 6: Start with PM2

```bash
pm2 start server.js --name "alphabot-api"
pm2 startup
pm2 save
```

## Step 7: Setup Nginx Reverse Proxy

```bash
sudo apt install -y nginx
sudo nano /etc/nginx/sites-available/default
```

Add:
```nginx
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Then:
```bash
sudo systemctl restart nginx
```

## Step 8: Setup SSL (Let's Encrypt)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot certonly --nginx -d yourdomain.com
```

## Your API is now live at:
```
https://yourdomain.com
```

## Cost (AWS Free Tier + after)
- EC2 t2.micro: $0-10/month
- RDS db.t3.micro: $0-15/month
- Total: ~$15-25/month for production

---

**Both Heroku and AWS work great. Heroku is faster to launch, AWS is better for scale.**
