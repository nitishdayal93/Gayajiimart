import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { FiMapPin, FiNavigation, FiClock, FiAlertCircle, FiWifi } from 'react-icons/fi';

export default function OrderTrackingMap({
  customerLocation,
  agentLocation,
  orderStatus,
  assignedAgent
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const customerMarkerRef = useRef(null);
  const agentMarkerRef = useRef(null);
  const routePolylineRef = useRef(null);

  const [routeInfo, setRouteInfo] = useState(null); // { distanceKm, etaMins }
  const [routeLoading, setRouteLoading] = useState(false);

  // Validate coordinates
  const hasCustomerCoords = Boolean(
    customerLocation &&
    typeof customerLocation.latitude === 'number' &&
    typeof customerLocation.longitude === 'number' &&
    !isNaN(customerLocation.latitude) &&
    !isNaN(customerLocation.longitude)
  );

  const hasAgentCoords = Boolean(
    agentLocation &&
    typeof agentLocation.lat === 'number' &&
    typeof agentLocation.lng === 'number' &&
    !isNaN(agentLocation.lat) &&
    !isNaN(agentLocation.lng)
  );

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Default center: Gaya, Bihar
    const defaultCenter = [24.7955, 85.0002];
    const initialCenter = hasCustomerCoords
      ? [customerLocation.latitude, customerLocation.longitude]
      : defaultCenter;

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: 14,
      zoomControl: false,
      attributionControl: false
    });

    // Add smooth zoom control to top-right
    L.control.zoom({ position: 'topright' }).addTo(map);

    // OpenStreetMap Clean Carto-style or OSM tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      subdomains: ['a', 'b', 'c']
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Customer Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (hasCustomerCoords) {
      const pos = [customerLocation.latitude, customerLocation.longitude];

      const customerIcon = L.divIcon({
        className: 'custom-customer-marker',
        html: `
          <div style="
            background: #047857;
            color: #ffffff;
            width: 38px;
            height: 38px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 12px rgba(4, 120, 87, 0.4);
            border: 3px solid #ffffff;
            font-size: 16px;
          ">
            📍
          </div>
        `,
        iconSize: [38, 38],
        iconAnchor: [19, 38],
        popupAnchor: [0, -38]
      });

      if (!customerMarkerRef.current) {
        customerMarkerRef.current = L.marker(pos, { icon: customerIcon })
          .addTo(map)
          .bindPopup('<b>Delivery Destination</b><br />Your saved address');
      } else {
        customerMarkerRef.current.setLatLng(pos);
      }
    } else if (customerMarkerRef.current) {
      customerMarkerRef.current.remove();
      customerMarkerRef.current = null;
    }
  }, [hasCustomerCoords, customerLocation?.latitude, customerLocation?.longitude]);

  // Update Agent Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (hasAgentCoords) {
      const pos = [agentLocation.lat, agentLocation.lng];

      const agentIcon = L.divIcon({
        className: 'custom-agent-marker',
        html: `
          <div style="
            position: relative;
            background: #10b981;
            color: #ffffff;
            width: 44px;
            height: 44px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 16px rgba(16, 185, 129, 0.5);
            border: 3px solid #ffffff;
            font-size: 20px;
          ">
            🛵
            <span style="
              position: absolute;
              top: -2px;
              right: -2px;
              width: 12px;
              height: 12px;
              background: #059669;
              border: 2px solid #ffffff;
              border-radius: 50%;
            "></span>
          </div>
        `,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
        popupAnchor: [0, -22]
      });

      if (!agentMarkerRef.current) {
        agentMarkerRef.current = L.marker(pos, { icon: agentIcon })
          .addTo(map)
          .bindPopup(`<b>${assignedAgent?.name || 'Delivery Partner'}</b><br />Live Location`);
      } else {
        agentMarkerRef.current.setLatLng(pos);
      }
    } else if (agentMarkerRef.current) {
      agentMarkerRef.current.remove();
      agentMarkerRef.current = null;
    }
  }, [hasAgentCoords, agentLocation?.lat, agentLocation?.lng, assignedAgent?.name]);

  // Calculate Real Driving Route between Agent and Customer Destination
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (hasCustomerCoords && hasAgentCoords) {
      const cLat = customerLocation.latitude;
      const cLng = customerLocation.longitude;
      const aLat = agentLocation.lat;
      const aLng = agentLocation.lng;

      // Fit bounds to show both markers
      const bounds = L.latLngBounds([
        [cLat, cLng],
        [aLat, aLng]
      ]);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 16 });

      // Fetch actual road route via OSRM public routing API
      const controller = new AbortController();
      setRouteLoading(true);

      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${aLng},${aLat};${cLng},${cLat}?overview=full&geometries=geojson`;

      fetch(osrmUrl, { signal: controller.signal })
        .then((res) => res.json())
        .then((data) => {
          if (data && data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const coordinates = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);

            if (routePolylineRef.current) {
              routePolylineRef.current.remove();
            }

            routePolylineRef.current = L.polyline(coordinates, {
              color: '#059669',
              weight: 5,
              opacity: 0.85,
              lineJoin: 'round',
              lineCap: 'round'
            }).addTo(map);

            const distanceKm = (route.distance / 1000).toFixed(1);
            const etaMins = Math.max(1, Math.round(route.duration / 60));

            setRouteInfo({
              distanceKm,
              etaMins
            });
          } else {
            drawFallbackLine([aLat, aLng], [cLat, cLng]);
          }
        })
        .catch((err) => {
          if (err.name !== 'AbortError') {
            drawFallbackLine([aLat, aLng], [cLat, cLng]);
          }
        })
        .finally(() => {
          setRouteLoading(false);
        });

      return () => {
        controller.abort();
      };
    } else {
      if (routePolylineRef.current) {
        routePolylineRef.current.remove();
        routePolylineRef.current = null;
      }
      setRouteInfo(null);

      // If only customer coords exist, center on customer
      if (hasCustomerCoords) {
        map.setView([customerLocation.latitude, customerLocation.longitude], 15);
      }
    }

    function drawFallbackLine(start, end) {
      if (routePolylineRef.current) {
        routePolylineRef.current.remove();
      }
      routePolylineRef.current = L.polyline([start, end], {
        color: '#059669',
        weight: 4,
        dashArray: '8, 8',
        opacity: 0.7
      }).addTo(map);

      const dKm = (map.distance(start, end) / 1000).toFixed(1);
      const estMins = Math.max(1, Math.round((Number(dKm) / 25) * 60));
      setRouteInfo({ distanceKm: dKm, etaMins: estMins });
    }
  }, [
    hasCustomerCoords,
    hasAgentCoords,
    customerLocation?.latitude,
    customerLocation?.longitude,
    agentLocation?.lat,
    agentLocation?.lng
  ]);

  return (
    <div className="relative w-full h-[420px] sm:h-[480px] lg:h-[540px] rounded-3xl overflow-hidden border border-gray-200 shadow-sm bg-slate-50">
      {/* 1. Leaflet Map Container */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* 2. Top-Left: Live Tracking Badge & ETA Chip (when GPS is active) */}
      <div className="absolute top-4 left-4 z-[500] flex flex-col gap-2 max-w-[85%] pointer-events-none">
        {hasAgentCoords && (
          <div className="inline-flex items-center gap-2 bg-emerald-600 text-white px-3.5 py-1.5 rounded-full shadow-md backdrop-blur-md pointer-events-auto">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
            </span>
            <span className="text-xs font-black tracking-wide uppercase">Live Delivery Tracking</span>
          </div>
        )}

        {routeInfo && (
          <div className="inline-flex items-center gap-3 bg-white/95 text-slate-900 px-4 py-2 rounded-2xl shadow-lg border border-emerald-100 backdrop-blur-md pointer-events-auto">
            <div className="flex items-center gap-1.5">
              <FiNavigation className="text-emerald-600 w-4 h-4" />
              <span className="text-xs font-extrabold">{routeInfo.distanceKm} km away</span>
            </div>
            <span className="text-gray-300">•</span>
            <div className="flex items-center gap-1.5">
              <FiClock className="text-emerald-600 w-4 h-4" />
              <span className="text-xs font-extrabold">~{routeInfo.etaMins} mins</span>
            </div>
          </div>
        )}
      </div>

      {/* 3. Honest Status Overlays when GPS is not active */}
      {!hasAgentCoords && (
        <div className="absolute bottom-4 left-4 right-4 z-[500] pointer-events-none">
          <div className="bg-white/95 backdrop-blur-md border border-gray-200 rounded-2xl p-4 shadow-lg flex items-start gap-3 pointer-events-auto max-w-lg mx-auto">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl shrink-0 mt-0.5">
              <FiWifi className="w-5 h-5 animate-pulse" />
            </div>
            <div className="space-y-0.5">
              <h4 className="text-xs font-extrabold text-slate-900">
                {assignedAgent
                  ? 'Delivery Partner Assigned — Awaiting GPS Signal'
                  : orderStatus === 'Delivered'
                  ? 'Order Delivered'
                  : orderStatus === 'Cancelled'
                  ? 'Order Cancelled'
                  : 'Order Confirmed — Partner Assignment in Progress'}
              </h4>
              <p className="text-[11px] text-slate-500 leading-snug">
                {assignedAgent
                  ? 'Your delivery partner is assigned. Live location and route will appear on the map as soon as they begin transit.'
                  : orderStatus === 'Delivered'
                  ? 'This order has arrived at your destination.'
                  : orderStatus === 'Cancelled'
                  ? 'This order has been cancelled.'
                  : 'Our store in Golbigha, Gaya is preparing your order. A delivery agent will be assigned shortly.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 4. Missing Customer Destination Coordinates Notice */}
      {!hasCustomerCoords && (
        <div className="absolute top-4 right-4 z-[500] pointer-events-none">
          <div className="inline-flex items-center gap-2 bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-xl shadow-xs text-xs font-bold pointer-events-auto">
            <FiAlertCircle className="w-4 h-4 text-rose-500" />
            <span>Delivery coordinates not mapped</span>
          </div>
        </div>
      )}
    </div>
  );
}
