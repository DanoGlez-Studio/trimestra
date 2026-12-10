import Link from "next/link";
import type { SettingsTab, SettingsTabId } from "./tabs";

/** Side nav for settings sections; the active tab comes from `?tab=` in the URL. */
export function SettingsNav({ tabs, active }: { tabs: readonly SettingsTab[]; active: SettingsTabId }) {
  return (
    <nav
      aria-label="Secciones de ajustes"
      className="flex flex-[0_1_230px] flex-col gap-0.5 max-md:w-full max-md:flex-none max-md:flex-row max-md:flex-wrap"
    >
      {tabs.map((tab) => {
        const on = tab.id === active;
        return (
          <Link
            key={tab.id}
            href={`/app/ajustes?tab=${tab.id}`}
            aria-current={on ? "page" : undefined}
            className={`min-h-10 border-l-2 px-3 py-2.5 text-left text-sm text-ink max-md:border-b-2 max-md:border-l-0 ${
              on
                ? "border-action bg-surface font-semibold"
                : "border-transparent font-normal hover:bg-surface-muted"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
