# Running Locally (on your own computer)

This is the quickest way to see the app working. No AWS account needed!

If you haven't already, read the [Opening a Command Line Window](../README.md#opening-a-command-line-window) section in the main README first.

---

## What You Need to Install

You need two tools installed before you start. Both are free.

### 1. Node.js (for the frontend)

Node.js lets you run JavaScript/TypeScript outside the browser. It comes with `npm`, a tool for installing packages.

- **Download:** https://nodejs.org/ (choose the **LTS** version — this is the stable, recommended one)
- **Verify it worked:** Open a Command Prompt (Windows) or Terminal (Mac/Linux) and type:
  ```
  node --version
  npm --version
  ```
  You should see version numbers printed out (e.g. `v20.11.0` and `10.2.0`). If you see "command not found" or "'node' is not recognized", the installation didn't work — try restarting your Command Prompt / Terminal and running the commands again.

> **Windows note:** The Node.js installer will offer to "Add to PATH". Make sure you tick that box! If you forget, close and reopen Command Prompt after installing.

### 2. Go (for the backend)

Go is a programming language made by Google. The backend server is written in Go.

- **Download:** https://go.dev/dl/ (choose the installer for your operating system)
- **Verify it worked:**
  ```
  go version
  ```
  You should see something like `go version go1.22.0 windows/amd64`.

---

## Step 1: Open a Command Prompt / Terminal

Open a Command Prompt (Windows) or Terminal (Mac/Linux). You need to **navigate to the project folder** — the folder that contains this project's files.

If you're not sure how to navigate, here's how:

**On Windows (Command Prompt):**
```cmd
cd C:\Users\YourName\path\to\luke
```

**On Mac or Linux:**
```bash
cd /path/to/luke
```

> **Tip:** In most file browsers, you can copy the folder path from the address bar. On Windows, you can also right-click inside the project folder in File Explorer and choose "Open in Terminal".

---

## Step 2: Install frontend dependencies

Run this command:

```
npm install
```

This downloads all the JavaScript libraries the frontend needs. It will create a `node_modules` folder (which can be quite large — that's normal). This only needs to be done once.

> **Windows note:** If you get permission errors, try running Command Prompt as Administrator (right-click the Command Prompt icon and choose "Run as administrator").

---

## Step 3: Start the backend

Open a **second** Command Prompt / Terminal window, navigate to the same project folder, and run:

```
go run main.go
```

You should see:
```
Go server starting on port 8080...
```

Leave this window open and running — it's your backend server. If you close it, the backend stops and the app won't work.

---

## Step 4: Start the frontend

Go back to your **first** Command Prompt / Terminal window and run:

**On Mac or Linux:**
```bash
REACT_APP_API_URL=http://localhost:8080 npm start
```

**On Windows (Command Prompt):**
```cmd
set REACT_APP_API_URL=http://localhost:8080
npm start
```

**On Windows (PowerShell):**
```powershell
$env:REACT_APP_API_URL="http://localhost:8080"
npm start
```

After a few seconds, your web browser will automatically open at http://localhost:3000. You should see the app!

Type a name, click "Say Hello", and you should see a greeting from the backend.

---

## Step 5: Stop everything

When you're done, press `Ctrl+C` in both Command Prompt / Terminal windows to stop the frontend and backend.

> **Windows note:** You might see "Terminate batch job (Y/N)?" — just type `Y` and press Enter.

---

## Troubleshooting

### "Failed to fetch" when clicking Say Hello

The backend isn't running. Check that:
1. Your second Command Prompt / Terminal window is still open
2. It shows "Go server starting on port 8080..."
3. You haven't accidentally closed it or pressed Ctrl+C in it

If it's stopped, just run `go run main.go` again in that window.

### `npm start` says the port is already in use

Another process is using port 3000. Either close it, or run the frontend on a different port:

**On Mac or Linux:**
```bash
PORT=3001 REACT_APP_API_URL=http://localhost:8080 npm start
```

**On Windows (Command Prompt):**
```cmd
set PORT=3001
set REACT_APP_API_URL=http://localhost:8080
npm start
```

### "command not found" or "'node' is not recognized"

Node.js isn't installed or isn't in your PATH. Try:
1. Closing and reopening your Command Prompt / Terminal
2. Re-running the installer and making sure "Add to PATH" is ticked
3. Restarting your computer

---

## Things to Try

Now that the app is running, here are some changes you can make to the code to see how things work. After each change, the app should automatically reload in your browser (you don't need to restart anything for frontend changes; for backend changes you need to stop and restart `go run main.go`).

### 1. Change the greeting message (backend)

Open `main.go` in a text editor (you can use VS Code, Notepad, or any editor you like). Find this line (line 35):

```go
Message: fmt.Sprintf("hello %s", name),
```

Change it to something else, for example:

```go
Message: fmt.Sprintf("Ahoy there, %s! Welcome aboard!", name),
```

**Save the file**, then stop the backend (press `Ctrl+C` in the backend window) and restart it with `go run main.go`. Now click "Say Hello" in the browser — you should see your new message!

### 2. Change the page title (frontend)

Open `src/App.tsx` in a text editor. Find this line (line 51):

```tsx
<h1>Two-Tier App Demo</h1>
```

Change it to whatever you like:

```tsx
<h1>Luke's Amazing App</h1>
```

**Save the file** — the browser should automatically update within a few seconds.

### 3. Change the background colour (frontend)

Open `src/App.css` in a text editor. Find this line (line 6):

```css
background-color: #282c34;
```

Change the colour. Some examples to try:

| Colour | Code |
|---|---|
| Dark blue | `#1a1a4e` |
| Dark green | `#1a4e2e` |
| Dark red | `#4e1a1a` |
| Pure black | `#000000` |
| White | `#ffffff` |

**Save the file** — the browser should update automatically.

> **Tip:** The `#` followed by 6 characters is called a "hex colour code". You can search for "colour picker" on Google to find the code for any colour you want.

### 4. Add a second field (frontend — more advanced)

This is a bigger change. Open `src/App.tsx` and try adding a second input field — perhaps for a "favourite colour" — and display it alongside the greeting. You'll need to:

1. Add a new `useState` variable (like `name` on line 5, but for colour)
2. Add a new `<input>` element (similar to the one on lines 53-58)
3. Include the colour in the API call or just display it in the frontend

Don't worry if you get errors — that's normal when learning! You can always undo your changes (press `Ctrl+Z` in your editor) to get back to a working state.
