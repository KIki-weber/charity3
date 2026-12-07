# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## Backend and uploaded media

The frontend uses `/api` by default. In development, the Vite proxy forwards both `/api` and `/uploads` to `http://localhost:3010`; set `VITE_API_PROXY_TARGET` in the frontend environment file to use a different backend host.

For deployments where the frontend and backend use different public origins, set `VITE_BACKEND_BASE_URL` to the backend origin so uploaded-media URLs point to the backend's `/uploads` route. If `VITE_API_BASE_URL` is an absolute backend URL ending in `/api`, its origin is used automatically unless `VITE_BACKEND_BASE_URL` is set.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
