import './CurrentWeatherWidget.css';

const CurrentWeatherWidgetSkeleton = () => {
  return (
    <div className="weather-widget weather-widget-skeleton">
      <div className="widget-content-wrapper">
        <div className="widget-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div className="skeleton-text skeleton-icon-small"></div>
            <div className="skeleton-text skeleton-title"></div>
          </div>
          <div className="skeleton-button"></div>
        </div>
        <div className="widget-content">
          <div className="widget-main">
            <div className="temperature-section">
              <div className="skeleton-text skeleton-temperature"></div>
              <div className="skeleton-text skeleton-feels-like"></div>
              <div className="skeleton-text skeleton-time"></div>
            </div>
          </div>
          <div className="skeleton-text skeleton-description"></div>
          <div className="skeleton-text skeleton-location"></div>
          <div className="widget-details">
            <div className="detail-item">
              <div className="skeleton-text skeleton-detail-label"></div>
              <div className="skeleton-text skeleton-detail-value"></div>
            </div>
            <div className="detail-item">
              <div className="skeleton-text skeleton-detail-label"></div>
              <div className="skeleton-text skeleton-detail-value"></div>
            </div>
            <div className="detail-item">
              <div className="skeleton-text skeleton-detail-label"></div>
              <div className="skeleton-text skeleton-detail-value"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CurrentWeatherWidgetSkeleton;

