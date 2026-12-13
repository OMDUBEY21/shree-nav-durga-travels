import { logout } from "@/app/actions/auth";
import { LogoutIcon } from "@/components/icons";

/** Shown under the page title on signed-in pages, so the header is the same everywhere. */
export function LogoutButton() {
  return (
    <form action={logout} className="mt-3">
      <button
        type="submit"
        className="flex items-center gap-2 rounded-md border border-border-blue bg-white px-3 py-1.5 text-sm font-medium text-label-blue hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <LogoutIcon className="h-4 w-4" />
        Log out
      </button>
    </form>
  );
}
