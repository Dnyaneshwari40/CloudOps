import AppRouter from "./router/AppRouter.jsx";
import ToastProvider from "./components/ToastProvider.jsx";

export default function App() {
  return (
    <ToastProvider>
      <AppRouter />
    </ToastProvider>
  );
}
