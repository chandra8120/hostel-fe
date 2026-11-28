import Routing from './features/Workspace';
import { AuthProvider } from './context/AuthProvider';
import { LanguageProvider } from './context/Language';

export default function App() {
  return (
    <LanguageProvider><AuthProvider>
      <Routing />
    </AuthProvider></LanguageProvider>
  );
}
