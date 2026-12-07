# UOKSDA Church Website

This is the official website project for the **University of Kabianga Seventh-day Adventist Church (UOKSDA)**, built using Next.js, React, TypeScript and Tailwind CSS.

## Getting Started

### 1. Clone or Open the Project

```bash
cd E:\uoksdaweb
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root directory.

Copy the sample configuration:

```bash
cp .env.example .env.local
```

On Windows PowerShell, you can alternatively run:

```powershell
Copy-Item .env.example .env.local
```

Configure the following variables in `.env.local`:

```env
NEXT_PUBLIC_APP_NAME="UOKSDA Church"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

NODE_ENV="development"

DATABASE_URL=""

AUTH_SECRET=""
AUTH_URL="http://localhost:3000"

RESEND_API_KEY=""

STORAGE_ENDPOINT=""
STORAGE_BUCKET=""
STORAGE_ACCESS_KEY=""
STORAGE_SECRET_KEY=""

REDIS_URL=""

NEXT_PUBLIC_YOUTUBE_CHANNEL_ID=""
```

**Note:** Some environment variables are reserved for future database, authentication, email, file storage and livestream integrations. They do not need active credentials until those features are implemented.

Never commit `.env.local` or expose private credentials.

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

The application automatically updates when you make changes to the source files.

### 5. Build the Application

To create a production build:

```bash
npm run build
```

To start the production server:

```bash
npm run start
```

## Project Structure

The project uses the Next.js App Router architecture.

```text
uoksdaweb/
├── public/
│   └── sda logo.jpg
│
├── src/
│   ├── app/
│   │   ├── about/
│   │   ├── announcements/
│   │   ├── contact/
│   │   ├── events/
│   │   ├── livestream/
│   │   ├── ministries/
│   │   ├── portal/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   │
│   ├── components/
│   │   ├── home/
│   │   ├── layout/
│   │   ├── portal/
│   │   ├── public/
│   │   ├── shared/
│   │   └── ui/
│   │
│   ├── lib/
│   │   ├── auth/
│   │   ├── db/
│   │   ├── utils/
│   │   └── validations/
│   │
│   ├── server/
│   │   ├── actions/
│   │   ├── repositories/
│   │   └── services/
│   │
│   └── types/
│
├── prisma/
├── docs/
├── tests/
├── .env.example
├── .env.local
├── .gitignore
├── components.json
├── next.config.ts
├── package.json
├── package-lock.json
└── tsconfig.json
```

## Technologies Used

- **Next.js 16** – Application framework.
- **React 19** – User interface development.
- **TypeScript** – Type-safe JavaScript.
- **Tailwind CSS 4** – Styling and responsive design.
- **shadcn/ui** – Reusable interface components.
- **Base UI** – Accessible UI primitives.
- **Lucide React** – Icons.
- **Node.js and npm** – Runtime and package management.
- **Git** – Version control.

## Development Setup

| Requirement | Version |
|---|---|
| Node.js | 26.13.1 |
| npm | 12.2.3 |
| Next.js | 16.5.0 |
| React | 19.3.1 |
| TypeScript | 5.9.3 |
| Tailwind CSS | 4.3.3 |

## Learn More

To learn more about the technologies used in this project:

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [shadcn/ui Documentation](https://ui.shadcn.com/)

## Deployment

The application can be deployed using the [Vercel Platform](https://vercel.com/), or another hosting provider that supports Next.js.

For more information, see the [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying).

---

**Project:** University of Kabianga Seventh-day Adventist Church (UOKSDA)  
**Application:** Church Website and Leadership Management System  
**Framework:** Next.js  
**Language:** TypeScript  
**Development Environment:** Windows
