# UOKSDA Church Website

This is the official website project for the University of Kabianga Seventh-day Adventist Church (UOKSDA), located in Kericho County, Kenya.

The website provides church information, announcements, events, ministries, livestreams and a leadership portal.

## Installation and Setup

### 1. Install the Required Software

Before running the project, install the following:

| Software | Purpose | Download |
|---|---|---|
| Node.js (LTS) | Runs the application and JavaScript tools | https://nodejs.org/ |
| Visual Studio Code | Code editor | https://code.visualstudio.com/ |
| Git | Version control | https://git-scm.com/ |
| PostgreSQL | Database (required when backend development begins) | https://www.postgresql.org/download/ |

**Note:** npm is installed automatically with Node.js. PostgreSQL will be configured when we begin the database and backend phase.

### 2. Verify the Installations

Open PowerShell or the VS Code terminal and run:

```powershell
node --version
npm --version
git --version
```

These commands should display the installed versions.

### 3. Open the Project

Navigate to the project directory:

```powershell
cd E:\uoksdaweb
```

Open the project in Visual Studio Code:

```powershell
code .
```

### 4. Install Project Dependencies

Run:

```powershell
npm install
```

This installs the packages and dependencies specified in `package.json`.

### 5. Configure Environment Variables

Create your local environment file by running:

```powershell
Copy-Item .env.example .env.local
```

Open `.env.local` and configure the required values as the project integrations are implemented.

**Important:** Do not upload or commit `.env.local` to GitHub because it may contain private credentials and secrets.

### 6. Run the Development Server

Start the application:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

The website will automatically reload when you make changes to the source files.

### 7. Build the Project

To check whether the project builds successfully, run:

```powershell
npm run build
```

To run the production build locally:

```powershell
npm run start
```

## Technologies Used

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide React
- PostgreSQL (planned)
- Prisma (planned)

## Project Structure

```text
uoksdaweb/
├── public/
├── prisma/
├── docs/
├── tests/
└── src/
    ├── app/
    ├── components/
    ├── lib/
    ├── server/
    └── types/
```

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [shadcn/ui Documentation](https://ui.shadcn.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

## Deployment

The website can be deployed using a hosting platform such as [Vercel](https://vercel.com/).

