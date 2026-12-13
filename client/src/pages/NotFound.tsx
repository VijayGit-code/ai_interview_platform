import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="gradient-bg grid min-h-screen place-items-center p-6 text-center">
      <div><p className="gradient-text text-8xl font-extrabold">404</p><p className="mt-2 text-muted-foreground">This page doesn't exist.</p><Button asChild className="mt-6"><Link to="/">Go home</Link></Button></div>
    </div>
  );
}
