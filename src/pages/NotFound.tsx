import { Link } from "react-router-dom";
import { EmptyState } from "../components/ui";

export function NotFoundPage() {
  return (
    <div className="page">
      <EmptyState action={<Link to="/" className="btn btn-default">Go home</Link>}>This page doesn't exist.</EmptyState>
    </div>
  );
}
