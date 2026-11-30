import { useEffect, useState } from "react";
import { Alert, BackHandler } from "react-native";
import * as Location from "expo-location";
import { supabase } from "../lib/supabase";

const MAPBOX_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

const formatAddress = (place) => {
  if (!place) return "";
  return [place.name, place.street, place.district, place.city, place.region]
    .filter((part, index, parts) => part && parts.indexOf(part) === index)
    .join(", ");
};

const getAddressLabel = async (coords, fallback) => {
  try {
    const [place] = await Location.reverseGeocodeAsync(coords);
    return formatAddress(place) || fallback;
  } catch (error) {
    console.warn("Reverse geocoding failed:", error.message);
    return fallback;
  }
};

export default function usePassengerBooking({
  mapRef,
  params,
  currentUser,
  activeBooking,
  createBooking,
  clearBooking,
  submitRiderRating,
  selectedService,
  setSheetExpanded,
  setBookingStep,
}) {
  const [initialRegion, setInitialRegion] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [destination, setDestination] = useState(null);
  const [pickupText, setPickupText] = useState("Getting current location...");
  const [destinationText, setDestinationText] = useState("");
  const [selectionTarget, setSelectionTarget] = useState(null);
  const [isGettingCurrentLocation, setIsGettingCurrentLocation] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchTarget, setSearchTarget] = useState("destination");
  const [isSearchingDestination, setIsSearchingDestination] = useState(false);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [distance, setDistance] = useState(0);
  const [routeError, setRouteError] = useState("");
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [tripNotes, setTripNotes] = useState("");
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoStatus, setPromoStatus] = useState("");
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [insurancePlus, setInsurancePlus] = useState(false);
  const [raincoatRequested, setRaincoatRequested] = useState(false);
  const [rainTip, setRainTip] = useState(0);

  const estimatedFare = distance > 0 ? 50 + distance * 25 : 0;
  const promoDiscount = appliedPromo
    ? Math.min(
        estimatedFare,
        appliedPromo.discountType === "percent"
          ? estimatedFare * (appliedPromo.discountValue / 100)
          : appliedPromo.discountValue
      )
    : 0;
  const raincoatFee = raincoatRequested ? 19 : 0;
  const totalFare = Math.max(0, estimatedFare - promoDiscount) + raincoatFee + rainTip;

  const handlePromoCodeInputChange = (value) => {
    setPromoCodeInput(value);
    if (appliedPromo) {
      setAppliedPromo(null);
      setPromoStatus("");
    }
  };

  const handleApplyPromo = async () => {
    const code = promoCodeInput.trim().toUpperCase();
    if (!code) {
      setPromoStatus("Enter a promo code first.");
      return { success: false };
    }
    if (estimatedFare <= 0 || isCalculatingRoute) {
      setPromoStatus("Set both trip locations and calculate the route first.");
      return { success: false };
    }

    setIsApplyingPromo(true);
    setPromoStatus("");
    try {
      const { data, error } = await supabase
        .from("promo_codes")
        .select("code, discount_type, discount_value")
        .eq("code", code)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        setAppliedPromo(null);
        setPromoStatus("This promo code is invalid, expired, or inactive.");
        return { success: false };
      }

      setAppliedPromo({
        code: data.code,
        discountType: data.discount_type,
        discountValue: Number(data.discount_value),
      });
      setPromoCodeInput(data.code);
      setPromoStatus("Promo applied. You save ₱" + Math.min(
        estimatedFare,
        data.discount_type === "percent"
          ? estimatedFare * (Number(data.discount_value) / 100)
          : Number(data.discount_value)
      ).toFixed(2) + ".");
      return { success: true };
    } catch (error) {
      setAppliedPromo(null);
      setPromoStatus(error.message || "Could not validate this promo code.");
      return { success: false, message: error.message };
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCodeInput("");
    setPromoStatus("");
  };

  useEffect(() => {
    let mounted = true;

    const loadCurrentLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();

        if (status !== "granted") {
          if (mounted) {
            setPickupText("Tap the map to set your pickup location");
            Alert.alert(
              "Location Permission",
              "Allow location access or tap the map to pin your pickup location."
            );
          }
          return;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const coords = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };

        if (!mounted) return;

        setCurrentLocation(coords);
        setInitialRegion({
          ...coords,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });

        const address = await getAddressLabel(coords, "Current location");
        if (mounted) setPickupText(address);
      } catch (error) {
        if (mounted) {
          setPickupText("Tap the map to set your pickup location");
          Alert.alert(
            "Location Error",
            error.message || "Moveon could not read your current location. Pin your pickup on the map."
          );
        }
      }
    };

    loadCurrentLocation();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const fetchRoute = async () => {
      if (!currentLocation || !destination) {
        setRouteCoordinates([]);
        setDistance(0);
        setRouteError("");
        setIsCalculatingRoute(false);
        return;
      }

      if (!MAPBOX_ACCESS_TOKEN) {
        setRouteCoordinates([]);
        setDistance(0);
        setRouteError("Mapbox is not configured. Add EXPO_PUBLIC_MAPBOX_TOKEN to calculate the ride fare.");
        setIsCalculatingRoute(false);
        return;
      }

      setIsCalculatingRoute(true);
      setRouteError("");

      try {
        const url =
          "https://api.mapbox.com/directions/v5/mapbox/driving/" +
          currentLocation.longitude + "," + currentLocation.latitude + ";" +
          destination.longitude + "," + destination.latitude +
          "?geometries=geojson&access_token=" + MAPBOX_ACCESS_TOKEN;

        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok || !data.routes || !data.routes.length) {
          throw new Error(data.message || "A driving route could not be calculated.");
        }

        const route = data.routes[0];
        if (!active) return;

        setRouteCoordinates(
          route.geometry.coordinates.map((coord) => ({
            latitude: coord[1],
            longitude: coord[0],
          }))
        );
        setDistance(route.distance / 1000);
      } catch (error) {
        if (active) {
          setRouteCoordinates([]);
          setDistance(0);
          setRouteError(error.message || "Route unavailable. Choose another location and try again.");
        }
      } finally {
        if (active) setIsCalculatingRoute(false);
      }
    };

    fetchRoute();

    return () => {
      active = false;
    };
  }, [currentLocation, destination]);

  useEffect(() => {
    if (!activeBooking) return;

    if (activeBooking.pickupCoords) {
      setCurrentLocation(activeBooking.pickupCoords);
      setPickupText(activeBooking.pickup || "Pickup location");
    }

    if (activeBooking.destinationCoords) {
      setDestination(activeBooking.destinationCoords);
      setDestinationText(activeBooking.destination || "Destination");
    }
  }, [activeBooking?.id]);

  useEffect(() => {
    if (params.savedLat == null || params.savedLng == null) return;

    const latitude = Number(params.savedLat);
    const longitude = Number(params.savedLng);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    const coords = { latitude, longitude };
    setDestination(coords);
    setDestinationText(String(params.savedName || "Saved destination"));
    setSearchQuery(String(params.savedName || ""));
    setSelectionTarget(null);

    mapRef.current?.animateToRegion(
      {
        ...coords,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      500
    );
  }, [params.savedLat, params.savedLng, params.savedName, params.selectionId]);

  useEffect(() => {
    if (activeBooking?.status === "Drop Off / Complete" && !activeBooking.passengerRating) {
      setIsRatingModalOpen(true);
    } else {
      setIsRatingModalOpen(false);
    }
  }, [activeBooking?.id, activeBooking?.status, activeBooking?.passengerRating]);

  useEffect(() => {
    const handleBackPress = () => {
      if (selectionTarget) {
        setSelectionTarget(null);
        return true;
      }

      if (activeBooking) return true;

      Alert.alert("Exit Moveon", "Are you sure you want to exit the app?", [
        { text: "Stay", style: "cancel" },
        { text: "Exit", style: "destructive", onPress: () => BackHandler.exitApp() },
      ]);
      return true;
    };

    const subscription = BackHandler.addEventListener("hardwareBackPress", handleBackPress);
    return () => subscription.remove();
  }, [selectionTarget, activeBooking?.id]);

  const handleMapPress = async (event) => {
    if (activeBooking) return;

    if (!selectionTarget) return;
    const coords = event.nativeEvent.coordinate;
    const target = selectionTarget;
    const fallback =
      coords.latitude.toFixed(5) + ", " + coords.longitude.toFixed(5);

    if (target === "pickup") {
      setCurrentLocation(coords);
      setPickupText("Pinned pickup location");
    } else {
      setDestination(coords);
      setDestinationText("Pinned destination");
    }

    setSelectionTarget(null);

    const address = await getAddressLabel(coords, fallback);
    if (target === "pickup") setPickupText(address);
    else setDestinationText(address);
    setSheetExpanded(true);
  };

  const handleSelectLocation = (target) => {
    if (target !== "pickup" && target !== "destination") return;
    setSearchTarget(target);
    setSelectionTarget(target);
    setSheetExpanded(false);
  };

  const handleUseCurrentLocation = async () => {
    if (isGettingCurrentLocation) return;
    setIsGettingCurrentLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Location Permission", "Allow location access to use your current pickup location.");
        return;
      }
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const coords = { latitude: location.coords.latitude, longitude: location.coords.longitude };
      setCurrentLocation(coords);
      setInitialRegion({ ...coords, latitudeDelta: 0.01, longitudeDelta: 0.01 });
      const address = await getAddressLabel(coords, "Current location");
      setPickupText(address);
      setSelectionTarget(null);
      setSearchTarget("pickup");
      mapRef.current?.animateToRegion({ ...coords, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 450);
      setSheetExpanded(true);
    } catch (error) {
      Alert.alert("Location Error", error.message || "Could not get your current location.");
    } finally {
      setIsGettingCurrentLocation(false);
    }
  };

  const handleSearchDestination = async () => {
    const query = searchQuery.trim();
    if (!query || isSearchingDestination || activeBooking) return;

    setIsSearchingDestination(true);

    try {
      const matches = await Location.geocodeAsync(query);
      if (!matches || !matches.length) {
        Alert.alert("Place Not Found", "Try a more complete address or a nearby landmark.");
        return;
      }

      const coords = {
        latitude: matches[0].latitude,
        longitude: matches[0].longitude,
      };
      const address = await getAddressLabel(coords, query);

      if (searchTarget === "pickup") {
        setCurrentLocation(coords);
        setPickupText(address);
      } else {
        setDestination(coords);
        setDestinationText(address);
      }
      setSelectionTarget(null);
      setSheetExpanded(true);

      mapRef.current?.animateToRegion(
        {
          ...coords,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        500
      );
    } catch (error) {
      Alert.alert("Search Failed", "Moveon could not find that place. Check the spelling and try again.");
    } finally {
      setIsSearchingDestination(false);
    }
  };

  const handleSwapLocations = () => {
    if (!currentLocation || !destination) {
      Alert.alert("Choose Both Locations", "Pin both pickup and destination before swapping them.");
      return;
    }

    const oldPickup = currentLocation;
    const oldPickupText = pickupText;

    setCurrentLocation(destination);
    setPickupText(destinationText);
    setDestination(oldPickup);
    setDestinationText(oldPickupText);
    setSelectionTarget(null);
  };

  const handleRebookTrip = (trip) => {
    const pickupCoords = trip?.pickup_coords || trip?.pickupCoords;
    const destinationCoords = trip?.destination_coords || trip?.destinationCoords;

    if (
      !pickupCoords ||
      !destinationCoords ||
      !Number.isFinite(Number(pickupCoords.latitude)) ||
      !Number.isFinite(Number(pickupCoords.longitude)) ||
      !Number.isFinite(Number(destinationCoords.latitude)) ||
      !Number.isFinite(Number(destinationCoords.longitude))
    ) {
      Alert.alert(
        "Previous locations unavailable",
        "This trip does not have saved map coordinates. Please choose the pickup and drop-off again."
      );
      return;
    }

    setCurrentLocation(pickupCoords);
    setDestination(destinationCoords);
    setPickupText(trip.pickup || "Previous pickup location");
    setDestinationText(trip.destination || "Previous drop-off location");
    setSearchQuery("");
    setSelectionTarget(null);
    setSearchTarget("destination");
    setPaymentMethod("Cash");
    setTripNotes("");
    setPromoCodeInput("");
    setAppliedPromo(null);
    setPromoStatus("");
    setInsurancePlus(false);
    setRaincoatRequested(false);
    setRainTip(0);
    setBookingStep?.("locations");
    setSheetExpanded(true);

    const latitude = (Number(pickupCoords.latitude) + Number(destinationCoords.latitude)) / 2;
    const longitude = (Number(pickupCoords.longitude) + Number(destinationCoords.longitude)) / 2;
    const latitudeDelta = Math.max(
      0.015,
      Math.abs(Number(pickupCoords.latitude) - Number(destinationCoords.latitude)) * 1.8
    );
    const longitudeDelta = Math.max(
      0.015,
      Math.abs(Number(pickupCoords.longitude) - Number(destinationCoords.longitude)) * 1.8
    );

    requestAnimationFrame(() => {
      mapRef.current?.animateToRegion(
        { latitude, longitude, latitudeDelta, longitudeDelta },
        500
      );
    });
  };

  const handleSubmitBooking = async () => {
    if (isSubmittingBooking) return;
    setIsSubmittingBooking(true);

    let result;
    try {
      result = await createBooking({
        passenger: currentUser?.full_name || "Passenger",
        service: selectedService,
        pickupCoords: currentLocation,
        destinationCoords: destination,
        destinationText,
        pickup: pickupText || "Current location",
        distance: distance.toFixed(2) + " km",
        baseFare: estimatedFare,
        fare: "₱" + totalFare.toFixed(2),
        paymentMethod,
        promoCode: appliedPromo?.code || null,
        promoDiscount,
        tripNotes: tripNotes.trim(),
        insurancePlus,
        raincoatRequested,
        raincoatFee,
        rainTip,
      });
    } catch (error) {
      result = {
        success: false,
        message: error.message || "Unexpected booking error.",
      };
    } finally {
      setIsSubmittingBooking(false);
    }

    if (!result?.success) {
      Alert.alert("Booking Failed", result?.message || "Your ride request could not be sent.");
    }
  };

  const handleConfirmBooking = () => {
    if (!currentLocation) {
      Alert.alert("Pickup Required", "Pin your pickup location on the map before booking.");
      return;
    }

    if (!destination) {
      Alert.alert("Destination Required", "Search or tap the map to pin your destination.");
      return;
    }

    if (isCalculatingRoute) {
      Alert.alert("Calculating Route", "Please wait while Moveon calculates the route and fare.");
      return;
    }

    if (routeError || distance <= 0) {
      Alert.alert("Route Not Available", routeError || "A valid road route is required before booking.");
      return;
    }

    Alert.alert(
      "Confirm " + selectedService + " Ride",
      "Pickup: " + pickupText +
        "\nDestination: " + destinationText +
        "\nDistance: " + distance.toFixed(2) + " km" +
        "\nRide fare: ₱" + estimatedFare.toFixed(2) +
        (promoDiscount > 0 ? "\nPromo discount: -₱" + promoDiscount.toFixed(2) : "") +
        (raincoatRequested ? "\nRaincoat: ₱19.00" : "") +
        (rainTip > 0 ? "\nRain tip: ₱" + rainTip.toFixed(2) : "") +
        "\nTotal cash payment: ₱" + totalFare.toFixed(2),
      [
        { text: "Review Again", style: "cancel" },
        { text: "Book Ride", onPress: handleSubmitBooking },
      ]
    );
  };

  const handleCancelBooking = async () => {
    const result = await clearBooking();

    if (!result?.success) {
      Alert.alert("Unable to Cancel", result?.message || "Please try again.");
      return;
    }

    setDestination(null);
    setDestinationText("");
    setDistance(0);
    setRouteCoordinates([]);
    setRouteError("");
    setSelectionTarget(null);
    setPaymentMethod("Cash");
    setTripNotes("");
    setPromoCodeInput("");
    setAppliedPromo(null);
    setPromoStatus("");
    setInsurancePlus(false);
    setRaincoatRequested(false);
    setRainTip(0);
  };

  const handleSubmitRating = async (rating) => {
    if (!activeBooking?.id || rating < 1 || isSubmittingRating) {
      return { success: false };
    }

    setIsSubmittingRating(true);

    let result;
    try {
      result = await submitRiderRating(activeBooking.id, rating);
    } catch (error) {
      result = {
        success: false,
        message: error.message || "Unexpected rating error.",
      };
    } finally {
      setIsSubmittingRating(false);
    }

    if (!result?.success) {
      Alert.alert("Rating Failed", result?.message || "Your rating could not be saved.");
      return { success: false, message: result?.message };
    }

    setIsRatingModalOpen(false);
    return { success: true };
  };

  return {
    initialRegion,
    currentLocation,
    destination,
    pickupText,
    destinationText,
    selectionTarget,
    searchQuery,
    setSearchQuery,
    searchTarget,
    setSearchTarget,
    isSearchingDestination,
    routeCoordinates,
    distance,
    estimatedFare,
    totalFare,
    paymentMethod,
    setPaymentMethod,
    tripNotes,
    setTripNotes,
    promoCodeInput,
    setPromoCodeInput: handlePromoCodeInputChange,
    appliedPromo,
    promoDiscount,
    promoStatus,
    isApplyingPromo,
    handleApplyPromo,
    handleRemovePromo,
    insurancePlus,
    setInsurancePlus,
    raincoatRequested,
    setRaincoatRequested,
    raincoatFee,
    rainTip,
    setRainTip,
    routeError,
    isCalculatingRoute,
    isSubmittingBooking,
    isRatingModalOpen,
    isSubmittingRating,
    handleMapPress,
    handleSelectLocation,
    handleUseCurrentLocation,
    isGettingCurrentLocation,
    handleSearchDestination,
    handleSwapLocations,
    handleRebookTrip,
    handleConfirmBooking,
    handleCancelBooking,
    handleSubmitRating,
    handleCloseSelection: () => {
      setSelectionTarget(null);
      setSheetExpanded(true);
    },
  };
}