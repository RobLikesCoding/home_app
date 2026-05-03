import React, { useState, useEffect } from 'react';

const Clock: React.FC = () => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col">
      <span className="clock-time">
        {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
      </span>
      <span className="card-label text-secondary" style={{ letterSpacing: '0.2em', marginTop: '2px' }}>
        {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}
      </span>
    </div>
  );
};

export default Clock;
