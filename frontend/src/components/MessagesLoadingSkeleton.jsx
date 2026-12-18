function MessagesLoadingSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading messages">
      {[...Array(5)].map((_, index) => {
        const isMine = index % 2 === 1;

        return (
          <div key={index} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
            <div
              className="pulse-block h-16 rounded-md bg-paper-sunken"
              style={{ width: isMine ? "52%" : "64%" }}
            />
          </div>
        );
      })}
    </div>
  );
}

export default MessagesLoadingSkeleton;
