# Two-Tier App Demo

This project is a simple example of how modern web applications work. It has two parts:

1. **The Frontend** (what you see in the browser) — built with React and TypeScript
2. **The Backend** (what runs on a server) — built with Go

When you type your name and click "Say Hello", the frontend sends your name to the backend, which replies with a greeting. Simple as that!

```
  You (Browser)              Frontend (React)              Backend (Go)
  ─────────────              ────────────────              ────────────
       │                          │                            │
       │  Type "Luke"             │                            │
       │  Click "Say Hello"       │                            │
       │ ────────────────────►    │                            │
       │                          │  Send "Luke" to backend    │
       │                          │ ──────────────────────►    │
       │                          │                            │
       │                          │    "hello Luke"            │
       │                          │ ◄──────────────────────    │
       │  Show "hello Luke"       │                            │
       │ ◄────────────────────    │                            │
```

---

## Guides

There are two separate guides depending on what you want to do:

- **[Running Locally](docs/running-locally.md)** — Run the app on your own computer. No AWS account needed. This is the best place to start, and includes some suggested changes you can try to get familiar with the code.

- **[Deploying to AWS](docs/deploying-to-aws.md)** — Put the app on the internet using Amazon Web Services. This guide walks you through every step from creating an AWS account to seeing your app live at a real web address.

---

## Opening a Command Line Window

Both guides require you to type commands into a **command line window** — a text-based window where you type commands and see their output. Here's how to open one:

| Operating System | What to open | How to find it |
|---|---|---|
| **Windows** | **Command Prompt** | Press the **Windows key**, type `cmd`, and press Enter |
| **Windows** (alternative) | **PowerShell** | Press the **Windows key**, type `powershell`, and press Enter |
| **Mac** | **Terminal** | Open **Finder > Applications > Utilities > Terminal**, or press **Cmd+Space** and type `Terminal` |
| **Linux** | **Terminal** | Look for "Terminal" in your applications menu, or press **Ctrl+Alt+T** |

> **Windows tip:** When the guides say "open a Command Prompt", you can use either **Command Prompt** or **PowerShell**. Where a command is different between the two, both versions are shown. If you're not sure which to use, **Command Prompt** is the simpler option.

---

## Project Structure

```
luke/
├── src/                    # Frontend source code (React + TypeScript)
│   ├── App.tsx             # Main component — the UI you see
│   ├── App.css             # Styling for the app
│   ├── index.tsx           # Entry point — loads App into the page
│   └── index.css           # Global styles
│
├── public/                 # Static files served as-is
│   └── index.html          # The HTML page that loads the React app
│
├── main.go                 # Backend server (for local development)
├── go.mod                  # Go module definition
│
├── lambda/                 # Backend adapted for AWS Lambda
│   ├── main.go             # Lambda handler
│   ├── go.mod              # Lambda Go module
│   └── go.sum              # Lambda dependency checksums
│
├── infra/                  # AWS infrastructure code (CDK)
│   ├── bin/
│   │   └── infra.ts        # CDK app entry point
│   ├── lib/
│   │   ├── app-stack.ts    # Main stack (Lambda, API Gateway, S3, CloudFront, Route 53)
│   │   └── certificate-stack.ts  # HTTPS certificate (must be in us-east-1)
│   ├── .env                # Your AWS config (not committed to git)
│   ├── CDK-Bootstrap.json  # IAM policy template for bootstrapping
│   ├── CDK-Execution.json  # IAM policy template for deploying
│   ├── generate-policies.sh # Script to fill in your account details
│   ├── cdk.json            # CDK configuration
│   ├── package.json        # CDK dependencies
│   └── tsconfig.json       # CDK TypeScript config
│
├── scripts/                # Helper scripts
│   ├── deploy.sh           # Builds and deploys the app to AWS
│   └── teardown.sh         # Removes all AWS resources
│
├── docs/                   # Documentation
│   ├── running-locally.md  # Guide: running on your own computer
│   └── deploying-to-aws.md # Guide: deploying to AWS
│
├── package.json            # Frontend dependencies
├── tsconfig.json           # Frontend TypeScript config
├── .gitignore              # Files excluded from git
└── README.md               # This file!
```

---

## How the Code Works

### Frontend (src/App.tsx)

The frontend is a single React component. Here's what it does in plain English:

1. Shows a text box and a "Say Hello" button
2. When you click the button, it sends your name to the backend API
3. When the backend replies, it shows the greeting on screen
4. If something goes wrong, it shows an error message

### Backend — Local (main.go)

This is a simple web server for local development:

1. Listens for requests on port 8080
2. When it receives a request at `/api/hello?name=Luke`, it replies with `{"message": "hello Luke"}`
3. That's it!

### Backend — AWS (lambda/main.go)

This does the same thing as `main.go`, but adapted for AWS Lambda:

- Instead of listening on a port, it receives events from API Gateway
- The logic is identical — take the name, return a greeting
- Lambda only runs (and charges you) when someone actually calls the API

### Infrastructure (infra/lib/app-stack.ts)

This file describes what AWS resources to create. Think of it as a blueprint:

- "I want a bucket to store my website files"
- "I want a Lambda function to run my backend"
- "I want an API Gateway to route requests to the Lambda"
- "I want CloudFront to serve everything from one domain with HTTPS"
- "I want a DNS record so my domain points to CloudFront"
