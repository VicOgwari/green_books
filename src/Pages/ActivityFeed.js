import React from 'react';

const ActivityFeed = ({ activities }) => {
  return (
    <div className="activity-feed">
      <h3>Recent Activity</h3>
      <ul>
        {activities.map((activity, index) => (
          <li key={index}>
            <strong>{activity.title}</strong>: {activity.description}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ActivityFeed;
