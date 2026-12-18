function UsersLoadingSkeleton() {
  return (
    <ul className="divide-y divide-rule/70" aria-label="Loading conversations">
      {[1, 2, 3, 4].map((item) => (
        <li key={item} className="flex items-center gap-3 px-4 py-3">
          <div className="pulse-block h-10 w-10 rounded-sm bg-paper-sunken" />
          <div className="flex-1 space-y-2">
            <div className="pulse-block h-3 w-1/2 rounded-[1px] bg-paper-sunken" />
            <div className="pulse-block h-2 w-1/4 rounded-[1px] bg-paper-sunken" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default UsersLoadingSkeleton;
