import "bootstrap/dist/css/bootstrap.min.css";
import { Container, Row, Col, Card, Nav } from "react-bootstrap";
import "bootstrap-icons/font/bootstrap-icons.css";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import "./HomeStyle.css";

export default function HomePage() {
  const navigate = useNavigate();

  const handleGoSession = () => {
    navigate("/SessionOverview");
  };
  const handleGoCalendar = () => {
    navigate("/Calendar");
  };
  const handleGoWeather = () => {
    navigate("/Weather");
  };

  const currentYear = new Date().getFullYear();

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchData() {
      const CACHE_KEY = "f1world-championship";

      const cachedResults = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");

      if (cachedResults.length > 0) {
        setResults(cachedResults);
      }

      try {
        let sessionsResponse = await fetch(
          `https://api.openf1.org/v1/sessions?year=${currentYear}&session_name=Race`,
        );

        if (!sessionsResponse.ok) {
          throw new Error("Could not fetch race sessions");
        }

        let sessionsData = await sessionsResponse.json();

        if (sessionsData.length === 0) {
          sessionsResponse = await fetch(
            `https://api.openf1.org/v1/sessions?year=${currentYear - 1}&session_name=Race`,
          );

          if (!sessionsResponse.ok) {
            throw new Error("Could not fetch previous race sessions");
          }

          sessionsData = await sessionsResponse.json();
        }

        if (sessionsData.length === 0) {
          throw new Error("No race sessions found");
        }

        const cutoffTime = Date.now() - 30 * 60 * 1000;

        const completedRaces = sessionsData
          .filter((session) => {
            return (
              session.date_end &&
              new Date(session.date_end).getTime() < cutoffTime
            );
          })
          .sort((a, b) => new Date(b.date_start) - new Date(a.date_start));

        if (completedRaces.length === 0) {
          throw new Error("No completed races available");
        }

        const latestRace = completedRaces[0];

        const [resChampionship, resDrivers] = await Promise.all([
          fetch(
            `https://api.openf1.org/v1/championship_drivers?session_key=${latestRace.session_key}`,
          ),
          fetch(
            `https://api.openf1.org/v1/drivers?session_key=${latestRace.session_key}`,
          ),
        ]);

        if (!resChampionship.ok || !resDrivers.ok) {
          throw new Error("Could not fetch championship data");
        }

        const resultsData = await resChampionship.json();
        const driversData = await resDrivers.json();

        if (resultsData.length === 0) {
          throw new Error("Championship data is empty");
        }

        const driverMap = {};

        driversData.forEach((d) => {
          driverMap[d.driver_number] = {
            full_name: d.full_name,
            last_name: d.last_name,
            name_acronym: d.name_acronym,
            team_name: d.team_name,
            team_colour: d.team_colour,
            country_code: d.country_code,
            headshot_url: d.headshot_url,
          };
        });

        const merged = [...resultsData]
          .sort((a, b) => a.position_current - b.position_current)
          .map((r) => ({
            ...r,
            ...(driverMap[r.driver_number] || {
              full_name: "Unknown",
              last_name: "Unknown",
              team_name: "",
              team_colour: "FFFFFF",
              country_code: "",
              headshot_url: "",
            }),
          }));

        setResults(merged);

        localStorage.setItem(CACHE_KEY, JSON.stringify(merged));

        setError(null);
      } catch (err) {
        console.error("HomePage API error:", err);

        if (cachedResults.length === 0) {
          setError("Could not fetch championship data");
        }
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [currentYear]);

  const [first, second, third] = results;
  const podium = [second, first, third].filter(Boolean); // sinistra, centro, destra

  return (
    <Container fluid>
      <Row className="mt-4 mb-5">
        <Col md={12} className="text-center title-main">
          <img src="/img/F1_world_logo_2.png" alt="Logo" />
        </Col>

        {/* season ended */}
        {/* <div className="d-flex justify-content-center align-content-center mb-1">
          <div className="season-ended"></div>
        </div>
        <p className="text-center text-white fw-bold mt-0 mb-0 rounded-3">
          2025 Season Ended
        </p>
        <div className="d-flex justify-content-center align-content-center mt-1 mb-2">
          <div className="season-ended"></div>
        </div> */}
        {/* ---------- */}

        <p className="text-secondary text-center fw-bold">
          <i class="bi bi-caret-down-fill"></i> Current top 3 drivers' world
          championship <i class="bi bi-caret-down-fill"></i>
        </p>
      </Row>

      <Row className="g-4">
        {loading && results.length === 0 ? (
          <Col xs={12} className="text-center text-secondary">
            Loading championship standings...
          </Col>
        ) : error && results.length === 0 ? (
          <Col xs={12} className="text-center text-danger">
            {error}
          </Col>
        ) : (
          podium.map((driver, index) => (
            <Col
              key={driver.driver_number}
              xs={12}
              md={4}
              className="d-flex justify-content-center"
            >
              <div
                className={`card-custom card-${index + 1}`}
                style={{
                  "--team-color": `#${driver.team_colour}`,
                }}
              >
                <div className="card-header">
                  <label className="avatar">{driver.position_current}°</label>

                  <div className="info">
                    <span className="info-1">{driver.full_name}</span>
                    <div className="content-1">
                      {driver.team_name?.toUpperCase()}
                    </div>
                  </div>
                </div>

                <div className="card-content">
                  <span className="info-2">{driver.points_current} PT</span>
                  <div className="content-2">{driver.country_code}</div>
                </div>
              </div>
            </Col>
          ))
        )}
      </Row>

      <Row className="mt-5 gy-4">
        <Col xs={12} md={4} className="d-flex justify-content-center">
          <Card
            className="text-center card-custom-2 w-75 w-md-50"
            onClick={handleGoSession}
          >
            <Card.Body>
              <i className="bi bi-flag fs-2"></i>
              <Card.Title className="mt-3">Session Overview</Card.Title>
              <p className="mt-2">Standings after a session</p>
            </Card.Body>
          </Card>
        </Col>

        <Col xs={12} md={4} className="d-flex justify-content-center">
          <Card
            className="text-center card-custom-2 w-75 w-md-50"
            onClick={handleGoCalendar}
          >
            <Card.Body>
              <i className="bi bi-calendar3 fs-2"></i>
              <Card.Title className="mt-3">Season Calendar</Card.Title>
              <p className="mt-2">Calendar Preview</p>
            </Card.Body>
          </Card>
        </Col>

        <Col xs={12} md={4} className="d-flex justify-content-center">
          <Card
            className="text-center card-custom-2 w-75 w-md-50"
            onClick={handleGoWeather}
          >
            <Card.Body>
              <i className="bi bi-cloud-sun fs-2"></i>
              <Card.Title className="mt-3">Weather</Card.Title>
              <p className="mt-2">Weather & Track Conditions</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
      <p className="text-white fs-3 mt-4 d-flex justify-content-center align-items-center card-animation-base">
        <i class="bi bi-caret-down-fill"></i>
      </p>
      <footer className="bg-dark text-white pt-4 pb-2 mt-footer mb-5 rounded-4 border border-1 border-danger">
        <Container>
          <Row className="text-center text-md-start">
            <Col md={4} className="mb-3 mb-md-0">
              <h5 className="fw-bold text-white mb-2">F1 World</h5>
              <p className="small text-secondary mb-3">
                Data provided by OpenF1 API
              </p>

              <p className="smaller text-secondary">
                This project is unofficial and is not associated in any way with
                the Formula 1 companies. F1, FORMULA ONE, FORMULA 1, FIA FORMULA
                ONE WORLD CHAMPIONSHIP, GRAND PRIX.
              </p>

              <p className="smaller text-secondary">
                This is a personal and educational project created solely for
                portfolio purposes, with no commercial intent.
              </p>
            </Col>

            <Col md={4} className="mb-3 mb-md-0">
              <h6 className="text-white fw-bold">Links</h6>
              <Nav className="flex-column">
                <Nav.Link
                  onClick={handleGoSession}
                  className="text-secondary p-0 mb-1 small text-underline-custom"
                >
                  Session Overview
                </Nav.Link>
                <Nav.Link
                  onClick={handleGoCalendar}
                  className="text-secondary p-0 mb-1 small text-underline-custom"
                >
                  Upcomping Races
                </Nav.Link>
                <Nav.Link
                  onClick={handleGoWeather}
                  className="text-secondary p-0 mb-1 small text-underline-custom"
                >
                  Weather
                </Nav.Link>
              </Nav>
            </Col>

            <Col md={4}>
              <h6 className="text-white fw-bold">Other Links</h6>
              <div className="d-flex justify-content-center justify-content-md-start gap-3">
                <a href="#github" className="text-secondary fs-6">
                  GitHub
                  <i className="bi bi-github ms-2"></i>
                </a>
                <a href="#linkedin" className="text-secondary fs-6">
                  Linkedin
                  <i className="bi bi-linkedin ms-2"></i>
                </a>
                {/* <a href="#instagram" className="text-secondary fs-6">
                  <i className="bi bi-instagram"></i>
                </a> */}
              </div>
            </Col>
            <p className="smaller text-secondary text-center">
              {" "}
              {currentYear}© - Alessandro - All rights reserved.
            </p>
          </Row>
        </Container>
      </footer>
    </Container>
  );
}
