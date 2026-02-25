# Deploying to AWS (putting it on the internet)

This guide walks you through every step of deploying the app to Amazon Web Services (AWS) so that anyone can visit it at a real web address (URL) like `https://myapp.example.com`.

If you haven't already, read the [Opening a Command Line Window](../README.md#opening-a-command-line-window) section in the main README first.

---

## What is AWS?

Amazon Web Services (AWS) is a cloud computing platform — essentially, a collection of computers owned by Amazon that you can rent by the minute. Instead of buying your own server and plugging it in at home, you tell AWS what you need and it sets it up for you.

AWS has a **free tier** for the first 12 months, which covers most of what this project uses.

---

## What Gets Created in AWS

When you deploy this project, the following resources are created automatically:

| Resource | What it does | Analogy |
|---|---|---|
| **S3 Bucket** | Stores the frontend files (HTML, CSS, JavaScript) | A folder on the internet |
| **Lambda Function** | Runs the backend code when someone calls the API | A waiter who only works when a customer arrives |
| **API Gateway** | Provides a URL for the backend API | The restaurant's front door |
| **CloudFront** | Delivers the website quickly worldwide and provides HTTPS | A chain of local branches so customers don't have to travel far |
| **ACM Certificate** | Provides the padlock icon (HTTPS) for your domain | The restaurant's health and safety certificate |
| **Route 53 Record** | Points your domain name to CloudFront | The signpost outside the restaurant |

Don't worry about understanding all of these right now — the deployment scripts handle everything.

---

## What You Need to Install

You need the following tools installed. All are free.

### 1. Node.js

- **Download:** https://nodejs.org/ (choose the **LTS** version)
- **Verify:** Open a Command Prompt (Windows) or Terminal (Mac/Linux) and type:
  ```
  node --version
  npm --version
  ```
  You should see version numbers. If not, close and reopen your Command Prompt / Terminal.

> **Windows note:** Make sure you tick "Add to PATH" during installation.

### 2. Go

- **Download:** https://go.dev/dl/
- **Verify:**
  ```
  go version
  ```

### 3. AWS CLI

The AWS CLI (Command Line Interface) lets you talk to AWS from your Command Prompt / Terminal.

- **Download:** https://aws.amazon.com/cli/
- **Verify:**
  ```
  aws --version
  ```

### 4. Docker

Docker is used during deployment to compile the Go code for AWS Lambda. You need it **installed and running**.

- **Download:** https://www.docker.com/products/docker-desktop/
- **Verify:**
  ```
  docker --version
  ```

> **Windows note:** Docker Desktop requires WSL 2 (Windows Subsystem for Linux). The Docker installer will guide you through setting this up if you don't have it already. You may need to restart your computer.

> **Important:** Docker Desktop must be **running** (not just installed) when you deploy. On Windows, look for the whale icon in the system tray (bottom-right corner of your screen). On Mac, look for it in the menu bar at the top.

### 5. Git (optional, but recommended)

- **Download:** https://git-scm.com/downloads
- **Windows note:** The Git installer includes "Git Bash", a command line window that behaves like Mac/Linux. This can be useful for running the deployment scripts.

---

## Step 1: Create an AWS Account

If you don't already have an AWS account:

1. Go to https://aws.amazon.com/ and click **Create an AWS Account**
2. Enter your email address, choose a password, and pick an account name (e.g. "My Personal Account")
3. Choose **Personal** account type
4. Enter your contact details
5. Enter a credit/debit card — AWS requires this even for the free tier, but you won't be charged unless you go over the free limits (which is very unlikely for this demo project)
6. Verify your identity (AWS will send a text or call you)
7. Choose the **Basic (Free)** support plan
8. Click **Complete Sign Up**

You'll receive an email when your account is ready (usually within a few minutes).

---

## Step 2: Create an IAM User

When you created your AWS account, you got a **root user** — this is like the master key to your account. You should **never** use the root user for day-to-day work. Instead, you create an **IAM user** (Identity and Access Management) — think of it like a separate login with only the permissions it needs.

### 2a: Sign in to the AWS Console

1. Go to https://console.aws.amazon.com/
2. Sign in with your **root user** email and password (the one you just created)

### 2b: Navigate to IAM

1. In the search bar at the top of the page, type **IAM** and click the first result
2. In the left-hand menu, click **Users**
3. Click the **Create user** button (top-right)

### 2c: Create the user

1. **User name:** Enter a name like `deployer` (this can be anything you like)
2. Do **not** tick "Provide user access to the AWS Management Console" — this user only needs command-line access
3. Click **Next**
4. On the "Set permissions" page, click **Next** (we'll add permissions later)
5. Click **Create user**

### 2d: Create an access key

You now need to create an **access key** — this is what lets the AWS CLI on your computer talk to AWS.

1. Click on your new user's name (e.g. `deployer`) to open their details page
2. Click the **Security credentials** tab
3. Scroll down to **Access keys** and click **Create access key**
4. Choose **Command Line Interface (CLI)**
5. Tick the confirmation checkbox at the bottom and click **Next**
6. Click **Create access key**
7. **IMPORTANT:** You will see an **Access key ID** and a **Secret access key**. Copy both of these somewhere safe (e.g. a text file on your computer). The secret key will **never be shown again** — if you lose it, you'll have to create a new one.

> **Security warning:** Treat the secret access key like a password. Never share it, never commit it to git, and never post it online. If someone gets your access key, they can use your AWS account and run up charges.

---

## Step 3: Configure the AWS CLI

Now tell the AWS CLI who you are. Open a Command Prompt (Windows) or Terminal (Mac/Linux) and run:

```
aws configure
```

It will ask you four questions:

| Question | What to enter |
|---|---|
| **AWS Access Key ID** | The access key ID from Step 2d |
| **AWS Secret Access Key** | The secret access key from Step 2d |
| **Default region name** | The AWS region closest to you (see table below) |
| **Default output format** | `json` |

**Common AWS regions:**

| Location | Region code |
|---|---|
| London | `eu-west-2` |
| Ireland | `eu-west-1` |
| Frankfurt | `eu-central-1` |
| US East (Virginia) | `us-east-1` |
| US West (Oregon) | `us-west-2` |
| Sydney | `ap-southeast-2` |
| Tokyo | `ap-northeast-1` |

---

## Step 4: Set up your domain name

Your app needs a domain name (like `myapp.example.com`). This project uses **Route 53**, which is AWS's domain name service.

### If you don't have a domain yet

1. In the AWS Console, search for **Route 53** and click it
2. Click **Registered domains** in the left menu, then **Register domains**
3. Search for a domain name you like (e.g. `myname.click` — `.click` domains are cheap, around $3/year)
4. Follow the steps to purchase it
5. AWS will automatically create a **Hosted Zone** for your domain

### If you already have a domain in Route 53

You just need to find your **Hosted Zone ID**:

1. In the AWS Console, go to **Route 53**
2. Click **Hosted zones** in the left menu
3. Click on your domain name
4. The **Hosted zone ID** is shown at the top — it looks like `Z0123456789ABCDEFGHIJ`

### If your domain is registered elsewhere

You'll need to either transfer it to Route 53 or create a hosted zone in Route 53 and point your domain's nameservers to it. This is more advanced — for simplicity, we recommend registering a new cheap domain directly in Route 53.

---

## Step 5: Create the environment file

The project needs to know your AWS account details. These are stored in a file called `infra/.env`.

An example file is provided at `infra/.env.example`. The easiest approach is to copy it and fill in your values:

**On Mac or Linux:**
```bash
cp infra/.env.example infra/.env
```

**On Windows (Command Prompt):**
```cmd
copy infra\.env.example infra\.env
```

Then open `infra/.env` in a text editor (Notepad, VS Code, etc.) and replace the placeholder values with your own.

Alternatively, you can create the file from scratch. Navigate to the project folder in your Command Prompt / Terminal, then create the file:

**On Mac or Linux:**
```bash
cat > infra/.env << 'EOF'
AWS_ACCOUNT=123456789012
AWS_REGION=eu-west-2
DOMAIN_NAME=myapp.example.com
HOSTED_ZONE_NAME=example.com
HOSTED_ZONE_ID=Z0123456789ABCDEFGHIJ
EOF
```

**On Windows (Command Prompt):**
```cmd
(
echo AWS_ACCOUNT=123456789012
echo AWS_REGION=eu-west-2
echo DOMAIN_NAME=myapp.example.com
echo HOSTED_ZONE_NAME=example.com
echo HOSTED_ZONE_ID=Z0123456789ABCDEFGHIJ
) > infra\.env
```

**On Windows (PowerShell):**
```powershell
@"
AWS_ACCOUNT=123456789012
AWS_REGION=eu-west-2
DOMAIN_NAME=myapp.example.com
HOSTED_ZONE_NAME=example.com
HOSTED_ZONE_ID=Z0123456789ABCDEFGHIJ
"@ | Set-Content infra\.env
```

> **Alternatively**, you can create this file using any text editor (Notepad, VS Code, etc.). Just create a file called `.env` inside the `infra` folder with the contents above.

Replace the values with your own:

| Value | What it is | Where to find it |
|---|---|---|
| **AWS_ACCOUNT** | Your 12-digit AWS account number | In the AWS Console, click your name in the top-right corner — the number is shown there |
| **AWS_REGION** | The AWS region you chose in Step 3 | e.g. `eu-west-2` for London |
| **DOMAIN_NAME** | The full address for your app | e.g. `myapp.example.com` |
| **HOSTED_ZONE_NAME** | The base domain (without the app part) | e.g. `example.com` |
| **HOSTED_ZONE_ID** | The ID of your Route 53 hosted zone | Found in Route 53 > Hosted zones (see Step 4) |

**Example:** If you bought the domain `myname.click` and want the app at `hello.myname.click`:
- `DOMAIN_NAME=hello.myname.click`
- `HOSTED_ZONE_NAME=myname.click`

---

## Step 6: Set up IAM permissions

Your IAM user (from Step 2) needs permission to create AWS resources. The project includes policy templates that define exactly what permissions are needed.

### 6a: Generate the policy files

The templates contain placeholders like `{{AWS_ACCOUNT}}` that need to be replaced with your actual values. A script does this for you.

**On Mac or Linux:**
```bash
cd infra
./generate-policies.sh
```

**On Windows with Git Bash:**
```bash
cd infra
bash generate-policies.sh
```

**On Windows without Git Bash:**

Open the files `infra/CDK-Bootstrap.json` and `infra/CDK-Execution.json` in a text editor (like Notepad). Use **Find & Replace** (Ctrl+H) to:
- Replace `{{AWS_ACCOUNT}}` with your 12-digit account number
- Replace `{{HOSTED_ZONE_ID}}` with your hosted zone ID

Save the edited files into a new folder called `infra/generated/`.

### 6b: Attach the policies to your IAM user

1. In the **AWS Console**, go to **IAM** (search for it in the top search bar)
2. Click **Users** in the left menu
3. Click on your user (e.g. `deployer`)
4. Click the **Permissions** tab
5. Click **Add permissions** (the dropdown button) > **Create inline policy**
6. Click the **JSON** tab (top-right of the policy editor)
7. Delete everything in the editor box
8. Open `infra/generated/CDK-Bootstrap.json` in a text editor, copy **all** of its contents, and paste them into the JSON editor in the browser
9. Click **Next**
10. Give the policy a name: `CDK-Bootstrap`
11. Click **Create policy**

Now repeat steps 5-11 for the second policy:
- Use the contents of `infra/generated/CDK-Execution.json`
- Name it `CDK-Execution`

---

## Step 7: Deploy!

Now you have everything in place. The project includes a deployment script that handles all the remaining steps automatically.

Make sure:
- Docker Desktop is **running** (look for the whale icon)
- You're in the project's root folder in your Command Prompt / Terminal

**On Mac or Linux:**
```bash
./scripts/deploy.sh
```

**On Windows (Git Bash):**
```bash
bash scripts/deploy.sh
```

**On Windows (Command Prompt or PowerShell) — if you don't have bash:**

You can run the steps manually instead:

```cmd
rem Install frontend dependencies
npm install

rem Install CDK dependencies
cd infra
npm install
cd ..

rem Build the frontend
set REACT_APP_API_URL=
npm run build

rem Bootstrap CDK (only needed the first time)
cd infra
npx cdk bootstrap aws://YOUR_ACCOUNT_NUMBER/us-east-1
npx cdk bootstrap aws://YOUR_ACCOUNT_NUMBER/YOUR_REGION
npx cdk deploy --all --require-approval never
```

Replace `YOUR_ACCOUNT_NUMBER` and `YOUR_REGION` with your values from the `.env` file.

The deployment will take **5-15 minutes** (mainly waiting for CloudFront to set up). When it finishes, you'll see output like:

```
Outputs:
TwoTierAppStack.SiteUrl = https://myapp.example.com
TwoTierAppStack.DistributionDomainName = d1234567890.cloudfront.net
```

Visit the **SiteUrl** and your app should be live on the internet!

---

## Tearing Down (removing everything from AWS)

If you want to delete all the AWS resources (to make sure you don't get charged):

**On Mac or Linux:**
```bash
./scripts/teardown.sh
```

**On Windows (Git Bash):**
```bash
bash scripts/teardown.sh
```

**On Windows (Command Prompt):**
```cmd
cd infra
npx cdk destroy --all
```

Type `y` when prompted to confirm.

This removes everything that was created in AWS. Your code on your computer is **not affected** — you can always deploy again later.

---

## Troubleshooting

### CDK deploy fails with "Access Denied"

Your IAM user is missing permissions. Check that:
1. You generated the policy files (Step 6a)
2. You attached **both** policies — `CDK-Bootstrap` and `CDK-Execution` — to your IAM user (Step 6b)
3. The `{{AWS_ACCOUNT}}` and `{{HOSTED_ZONE_ID}}` placeholders were correctly replaced with your real values

### CDK deploy fails with "bootstrap stack version" error

CDK hasn't been bootstrapped in your region yet. The deploy script does this automatically, but if you're running manually:
```
cd infra
npx cdk bootstrap aws://YOUR_ACCOUNT_NUMBER/us-east-1
npx cdk bootstrap aws://YOUR_ACCOUNT_NUMBER/YOUR_REGION
```

### Docker errors during deployment

Make sure Docker Desktop is **running** (not just installed). Look for:
- **Windows:** The whale icon in the system tray (bottom-right of your screen). If it's not there, open Docker Desktop from the Start menu and wait for it to finish starting.
- **Mac:** The whale icon in the menu bar (top of your screen).

### "No credentials configured" error

Run `aws configure` again (Step 3) and make sure you entered your access key ID and secret access key correctly.

### The website loads but "Say Hello" doesn't work

Open your browser's developer tools (press **F12**), click the **Console** tab, and look for red error messages. Common causes:
- The Lambda function hasn't finished deploying yet — wait a minute and try again
- CloudFront is still setting up — this can take up to 15 minutes after deployment

### I want to deploy changes after editing the code

After making code changes, just run the deploy script again:

**On Mac or Linux:**
```bash
./scripts/deploy.sh
```

**On Windows (Git Bash):**
```bash
bash scripts/deploy.sh
```

The script will rebuild the frontend and update the deployment.

---

## Cost

This project uses AWS services that are mostly covered by the **AWS Free Tier** for the first 12 months:

| Service | Free tier allowance |
|---|---|
| **Lambda** | 1 million requests per month |
| **API Gateway** | 1 million API calls per month |
| **S3** | 5 GB storage |
| **CloudFront** | 1 TB data transfer per month |

For a demo project with low traffic, the cost should be **negligible or free**. However:
- Always check your billing dashboard at https://console.aws.amazon.com/billing/
- **Tear down the resources** when you're done experimenting (see "Tearing Down" above)
- The only ongoing cost might be a domain name if you purchased one through Route 53 (typically $3-$12/year depending on the extension)
