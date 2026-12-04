import { cache, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./LiveSessionBanner.css";

const CACHE_KEY = "f1world-sessions";
const CACHE_DURATION = 6 * 60 * 60 * 1000;
const CHECK_INTERVAL = 15 * 1000;

export default function LiveSessionBanner() {
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [liveSession, setLiveSession] = useState(null);

  useEffect(() => {
    const currentYear = new Date().getFullYear();

    async function fetchSessions() {
      try {
        const cachedData = JSON.parse(
          localStorage.getItem(CACHE_KEY) || "null",
        );

        const cacheIsValid =
          cachedData &&
          cachedData.year === currentYear &&
          Date.now() - cachedData.timestamp < CACHE_DURATION;
        if (cacheIsValid) {
          setSessions(cachedData.sessions);
          return;
        }

        const response = await fetch(
          `https://api.openf1.org/v1/sessions?year=${currentYear}`,
        );

        if (!response.ok) {
          throw new Error("Could not fetch F1 sessions");
        }

        const data = await response.json();

        const validSessions = data
          .filter(
            (session) =>
              !session.is_cancelled && session.date_start && session.date_end,
          )
          .sort((a, b) => new Date(a.date_start) - new Date(b.date_start));

        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            year: currentYear,
            timestamp: Date.now(),
            sessions: validSessions,
          }),
        );

        setSessions(validSessions);
      } catch (error) {
        console.error("LiveSessionBanner:", error);

        try {
          const cachedData = JSON.parse(
            localStorage.getItem(CACHE_KEY) || "null",
          );

          if (cachedData?.sessions) {
            setSessions(cachedData.sessions);
          }
        } catch {
          setSessions([]);
        }
      }
    }

    fetchSessions();

    const refreshInterval = setInterval(fetchSessions, CACHE_DURATION);

    return () => clearInterval(refreshInterval);
  }, []);

  useEffect(() => {
    function checkLiveSession() {
      const now = Date.now();

      const activeSession = sessions.find((session) => {
        const start = new Date(session.date_start).getTime();
        const end = new Date(session.date_end).getTime();

        return now >= start && now <= end;
        // return true;
      });
      setLiveSession(activeSession || null);
    }

    checkLiveSession();

    const checkInterval = setInterval(checkLiveSession, CHECK_INTERVAL);

    return () => clearInterval(checkInterval);
  }, [sessions]);

  if (!liveSession) {
    return null;
  }

  return (
    <div
      className="live-session-banner"
      role="status"
      aria-live="polite"
      onClick={() => navigate("/Calendar")}
    >
      <div className="live-banner-indicator">
        <span className="live-dot"></span>
        <span>LIVE</span>
      </div>

      <div className="live-banner-info">
        <span className="live-banner-title">
          {liveSession.meeting_name || liveSession.country_name}
        </span>

        <span className="live-banner-session">
          {liveSession.session_name}
          {liveSession.location && ` · ${liveSession.location}`}
        </span>
      </div>

      <div className="live-banner-action">
        <span>Check The Calendar</span>
        <i className="bi bi-arrow-up-right"></i>
      </div>
    </div>
  );
}
