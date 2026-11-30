import React, { useEffect, useMemo, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";

const MAPBOX_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

const DEFAULT_REGION = {
  latitude: 8.4542,
  longitude: 124.6319,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

const regionZoom = (latitudeDelta = 0.04) => {
  const delta = Math.max(0.002, Number(latitudeDelta) || 0.04);
  return Math.max(9, Math.min(18, Math.log2(360 / delta)));
};

const buildMapHtml = (token, initialRegion) => {
  const safeToken = JSON.stringify(token || "");
  const safeCenter = JSON.stringify([
    initialRegion.longitude,
    initialRegion.latitude,
  ]);
  const safeZoom = JSON.stringify(regionZoom(initialRegion.latitudeDelta));

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.6.0/mapbox-gl.css" rel="stylesheet" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #e8eef3; }
    .mapboxgl-ctrl-logo { margin: 0 0 5px 5px !important; }
    .mapboxgl-ctrl-attrib { font-size: 9px !important; }
    .moveon-marker { width: 20px; height: 20px; border-radius: 50%; box-sizing: border-box; }
    .moveon-pickup { background: #ffffff; border: 5px solid #0284c7; }
    .moveon-dropoff { background: #ef8a58; border: 3px solid #ffffff; box-shadow: 0 1px 5px #0005; }
    .moveon-driver { width: 19px; height: 19px; background: #0284c7; border: 4px solid #ffffff; box-shadow: 0 1px 6px #0007; }
    #map-error { display:none; position:absolute; left:12px; right:12px; top:12px; background:#7f1d1d; color:#fff; border-radius:10px; padding:10px; font:13px Arial,sans-serif; z-index:10; }
  </style>
</head>
<body>
  <div id="map"></div>
  <div id="map-error"></div>
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.6.0/mapbox-gl.js"></script>
  <script>
    (function () {
      var token = ${safeToken};
      var initialCenter = ${safeCenter};
      var initialZoom = ${safeZoom};
      var markers = {};
      var map = null;
      var routeSourceId = "moveon-route-source";

      function send(payload) {
        try {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        } catch (_) {}
      }

      function showError(message) {
        var box = document.getElementById("map-error");
        box.textContent = message;
        box.style.display = "block";
      }

      function setMarker(id, point, markerClass, title) {
        if (!point || !Number.isFinite(Number(point.latitude)) || !Number.isFinite(Number(point.longitude))) {
          if (markers[id]) {
            markers[id].remove();
            delete markers[id];
          }
          return;
        }

        var coordinate = [Number(point.longitude), Number(point.latitude)];
        if (!markers[id]) {
          var element = document.createElement("div");
          element.className = "moveon-marker " + markerClass;
          markers[id] = new mapboxgl.Marker({ element: element, anchor: "center" })
            .setLngLat(coordinate)
            .setPopup(new mapboxgl.Popup({ offset: 12 }).setText(title || "Location"))
            .addTo(map);
        } else {
          markers[id].setLngLat(coordinate);
        }
      }

      function setRoute(points) {
        if (!map || !map.getSource(routeSourceId)) return;
        var coordinates = Array.isArray(points)
          ? points.filter(function (point) {
              return point &&
                Number.isFinite(Number(point.latitude)) &&
                Number.isFinite(Number(point.longitude));
            }).map(function (point) {
              return [Number(point.longitude), Number(point.latitude)];
            })
          : [];

        map.getSource(routeSourceId).setData({
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: coordinates.length > 1 ? coordinates : []
          }
        });
      }

      window.moveonApply = function (data) {
        if (!map || !data) return;
        setMarker("driver", data.currentLocation, "moveon-driver", data.currentLocationTitle || "Current location");
        setMarker("pickup", data.pickupLocation, "moveon-pickup", "Passenger pickup");
        setMarker("destination", data.destination, "moveon-dropoff", "Passenger destination");
        setRoute(data.routeCoordinates || []);
      };

      window.moveonCamera = function (region, duration) {
        if (!map || !region) return;
        map.easeTo({
          center: [Number(region.longitude), Number(region.latitude)],
          zoom: Math.max(9, Math.min(18, Math.log2(360 / Math.max(0.002, Number(region.latitudeDelta) || 0.04)))),
          duration: Number(duration) || 350
        });
      };

      if (!token) {
        showError("Mapbox token is missing. Add EXPO_PUBLIC_MAPBOX_TOKEN to your .env file.");
        send({ type: "error", message: "Mapbox access token is missing." });
        return;
      }

      try {
        mapboxgl.accessToken = token;
        map = new mapboxgl.Map({
          container: "map",
          style: "mapbox://styles/mapbox/streets-v12",
          center: initialCenter,
          zoom: initialZoom,
          attributionControl: true,
          logoPosition: "bottom-left"
        });

        map.addControl(new mapboxgl.NavigationControl({ showCompass: true }), "top-right");

        map.on("load", function () {
          map.addSource(routeSourceId, {
            type: "geojson",
            data: {
              type: "Feature",
              properties: {},
              geometry: { type: "LineString", coordinates: [] }
            }
          });
          map.addLayer({
            id: "moveon-route-line",
            type: "line",
            source: routeSourceId,
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": "#0284c7", "line-width": 5 }
          });
          send({ type: "ready" });
        });

        map.on("click", function (event) {
          send({
            type: "mapPress",
            latitude: event.lngLat.lat,
            longitude: event.lngLat.lng
          });
        });

        map.on("error", function (event) {
          var message = event && event.error && event.error.message;
          if (message) console.warn("Mapbox GL JS:", message);
        });
      } catch (error) {
        showError(error && error.message ? error.message : "Mapbox could not start.");
        send({ type: "error", message: error && error.message ? error.message : "Mapbox could not start." });
      }
    })();
  </script>
</body>
</html>`;
};

export default function MapboxMapView({
  mapRef,
  initialRegion = DEFAULT_REGION,
  currentLocation = null,
  currentLocationTitle = "Current location",
  pickupLocation = null,
  destination = null,
  routeCoordinates = [],
  onMapPress,
  onMapReady,
  style,
}) {
  const webViewRef = useRef(null);
  const isReadyRef = useRef(false);
  const pendingCameraRef = useRef(null);

  const html = useMemo(
    () => buildMapHtml(MAPBOX_ACCESS_TOKEN, initialRegion || DEFAULT_REGION),
    []
  );

  useEffect(() => {
    const controller = {
      animateToRegion: (region, duration = 350) => {
        if (!region) return;
        const command = {
          latitude: Number(region.latitude),
          longitude: Number(region.longitude),
          latitudeDelta: Number(region.latitudeDelta) || 0.04,
        };
        if (!isReadyRef.current) {
          pendingCameraRef.current = { region: command, duration };
          return;
        }
        webViewRef.current?.injectJavaScript(
          "window.moveonCamera && window.moveonCamera(" +
            JSON.stringify(command) +
            "," + Number(duration) + "); true;"
        );
      },
    };

    if (mapRef) mapRef.current = controller;
    return () => {
      if (mapRef && mapRef.current === controller) mapRef.current = null;
      isReadyRef.current = false;
    };
  }, [mapRef]);

  useEffect(() => {
    if (!isReadyRef.current) return;
    const payload = {
      currentLocation,
      currentLocationTitle,
      pickupLocation,
      destination,
      routeCoordinates,
    };
    webViewRef.current?.injectJavaScript(
      "window.moveonApply && window.moveonApply(" +
        JSON.stringify(payload) +
        "); true;"
    );
  }, [
    currentLocation?.latitude,
    currentLocation?.longitude,
    currentLocationTitle,
    pickupLocation?.latitude,
    pickupLocation?.longitude,
    destination?.latitude,
    destination?.longitude,
    routeCoordinates,
  ]);

  const handleMessage = (event) => {
    let message;
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch (error) {
      console.warn("Invalid Mapbox WebView message:", error.message);
      return;
    }

    if (message.type === "ready") {
      isReadyRef.current = true;
      const latestData = {
        currentLocation,
        currentLocationTitle,
        pickupLocation,
        destination,
        routeCoordinates,
      };
      webViewRef.current?.injectJavaScript(
        "window.moveonApply && window.moveonApply(" +
          JSON.stringify(latestData) +
          "); true;"
      );
      if (pendingCameraRef.current) {
        const pending = pendingCameraRef.current;
        pendingCameraRef.current = null;
        mapRef?.current?.animateToRegion(pending.region, pending.duration);
      } else {
        mapRef?.current?.animateToRegion(initialRegion || DEFAULT_REGION, 350);
      }
      onMapReady?.();
      return;
    }

    if (message.type === "mapPress" && onMapPress) {
      onMapPress({
        nativeEvent: {
          coordinate: {
            latitude: Number(message.latitude),
            longitude: Number(message.longitude),
          },
        },
      });
      return;
    }

    if (message.type === "error") {
      console.warn("Mapbox map:", message.message);
    }
  };

  return (
    <View style={[styles.container, style]}>
      <WebView
        ref={webViewRef}
        originWhitelist={["*"]}
        source={{ html, baseUrl: "https://moveon.local" }}
        style={styles.webView}
        javaScriptEnabled
        domStorageEnabled
        geolocationEnabled
        mixedContentMode="always"
        onMessage={handleMessage}
        onError={(event) => console.warn("Mapbox WebView error:", event.nativeEvent.description)}
        onContentProcessDidTerminate={() => webViewRef.current?.reload()}
        scrollEnabled={false}
        bounces={false}
        allowFileAccess
      />
      {!MAPBOX_ACCESS_TOKEN && (
        <View pointerEvents="none" style={styles.missingToken}>
          <Text style={styles.missingTokenText}>Mapbox token missing in .env</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: "hidden" },
  webView: { flex: 1, backgroundColor: "#e8eef3" },
  missingToken: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: "#7f1d1d",
  },
  missingTokenText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
});
