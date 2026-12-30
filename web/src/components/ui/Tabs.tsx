import styles from "./Tabs.module.css";

export interface TabItem<T extends string = string> {
  key: T;
  label: string;
  count?: number;
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  activeKey: T;
  onChange: (key: T) => void;
  ariaLabel?: string;
}

export function Tabs<T extends string = string>({
  items,
  activeKey,
  onChange,
  ariaLabel = "Sections",
}: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={styles.tabList}>
      {items.map((item) => {
        const isActive = item.key === activeKey;
        return (
          <button
            key={item.key}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(item.key)}
            className={`${styles.tab} ${isActive ? styles.active : ""}`}
          >
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span className={styles.count}>{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
