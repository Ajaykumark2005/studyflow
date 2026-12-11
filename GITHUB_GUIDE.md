# Put Studyflow on GitHub

You can upload the source before installing dependencies or configuring login.

## 1. Extract the download

Unzip `Studyflow_GitHub_Source.zip`. Open the inner `studyflow` folder in VS Code. You should see `package.json`, `README.md`, `app`, `components`, and `lib` directly inside this folder.

Upload the extracted source files, rather than uploading only the ZIP, so GitHub can display the code.

## 2. Create an empty repository

1. Sign in at https://github.com/new.
2. Name the repository `studyflow`.
3. Use Public if you want recruiters to see it. Use Private if you want to review it first.
4. Leave the options for adding a README, .gitignore and license unchecked; this source already includes a README and .gitignore.
5. Create the repository and copy its HTTPS repository URL.

## 3. Open the terminal in the project

In VS Code, open Terminal → New Terminal. Check that it is inside the extracted `studyflow` folder:

```sh
pwd
ls
```

`ls` should show `package.json` and `README.md`.

## 4. Make your first commit

Run these commands one at a time:

```sh
git init -b main
git add .
git status
git commit -m "Add Studyflow learning platform"
```

The status should contain source files and the `.env.example` template. It should not contain `.env.local`, `.dev.vars`, `node_modules`, `dist` or `.wrangler`. The included `.gitignore` excludes those items.

If Git asks for your identity, configure it for this repository, then repeat the commit:

```sh
git config user.name "YOUR_NAME"
git config user.email "YOUR_GITHUB_COMMIT_EMAIL"
```

Replace the placeholders. You may use the private commit email shown in GitHub → Settings → Emails.

## 5. Push to GitHub

Replace `YOUR_USERNAME` with your actual GitHub username:

```sh
git remote add origin https://github.com/YOUR_USERNAME/studyflow.git
git push -u origin main
```

Authenticate using GitHub's supported sign-in flow. Your normal account password is not an HTTPS Git password. If authentication is awkward, use GitHub Desktop to open the local repository and publish it, or authenticate with GitHub CLI using `gh auth login` and `gh auth setup-git` before pushing.

Refresh the repository page. You should see the folders and the rendered README.

## 6. Improve its presentation

- Add a short description: “A full-stack learning platform with career paths, practice, study scheduling, private video uploads and a rule-based study helper.”
- Put your running website URL in the repository's About → Website field.
- Read `CODE_GUIDE.md` and make one small improvement you can explain yourself.
- Add a demo screenshot only after checking it contains no private account details.

## Later updates

After making changes:

```sh
git add .
git diff --cached --stat
git commit -m "Describe your change"
git push
```

Publishing code to GitHub stores and shares the source. It does not update the hosted Studyflow website or create Cloudflare/Supabase resources.

Official instructions: https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github
