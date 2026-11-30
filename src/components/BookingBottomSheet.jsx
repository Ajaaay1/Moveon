import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const BLUE = "#0284C7";
const DARK_ACCENT = "#719FB7";
const PALE_BLUE = "#E4F5FC";
const TEXT = "#101827";
const MUTED = "#778391";
const BORDER = "#E5EAF0";

function splitLocationLabel(value, fallback) {
  const parts = String(value || "").split(",").map((part) => part.trim()).filter(Boolean);
  return {
    title: parts[0] || fallback,
    subtitle: parts.slice(1).join(", ") || "Selected location",
  };
}

function ServiceCard({ icon, title, detail, onPress, dark }) {
  return (
    <TouchableOpacity
      style={[styles.serviceCard, dark && styles.darkServiceCard]}
      onPress={onPress}
      activeOpacity={0.82}
    >
      <View style={[styles.serviceIcon, dark && styles.darkServiceIcon]}>
        <Ionicons name={icon} size={31} color={dark ? DARK_ACCENT : BLUE} />
      </View>
      <Text style={[styles.serviceName, dark && styles.darkText]}>{title}</Text>
      <Text style={[styles.serviceDetail, dark && styles.darkMuted]}>{detail}</Text>
    </TouchableOpacity>
  );
}

function RecentTripCard({ trip, onRebook, dark }) {
  return (
    <View style={[styles.recentTripCard, dark && styles.darkCard]}>
      <View style={styles.recentTripHeader}>
        <View style={styles.recentTripService}>
          <View style={[styles.recentTripIcon, dark && styles.darkIconSurface]}>
            <Ionicons
              name={trip.service === "Car" ? "car-sport-outline" : "bicycle-outline"}
              size={22}
              color={dark ? DARK_ACCENT : BLUE}
            />
          </View>
          <Text style={[styles.recentTripServiceText, dark && styles.darkText]}>{trip.service || "Motorcycle"}</Text>
        </View>
        <TouchableOpacity style={styles.rebookButton} onPress={() => onRebook(trip)} activeOpacity={0.8}>
          <Text style={[styles.rebookText, dark && styles.darkAccent]}>Rebook</Text>
          <Ionicons name="arrow-forward" size={15} color={dark ? DARK_ACCENT : BLUE} />
        </TouchableOpacity>
      </View>
      <View style={[styles.recentTripLocations, dark && styles.darkInset]}>
        <View style={styles.recentTripLine}>
          <View style={styles.recentPickupDot} />
          <Text style={[styles.recentTripAddress, dark && styles.darkText]} numberOfLines={1}>
            {trip.pickup || "Pickup location"}
          </Text>
        </View>
        <View style={styles.recentTripLine}>
          <View style={styles.recentDropDot} />
          <Text style={[styles.recentTripAddress, dark && styles.darkText]} numberOfLines={1}>
            {trip.destination || "Drop-off location"}
          </Text>
        </View>
      </View>
    </View>
  );
}

function MapAction({ icon, label, onPress, secondary, loading, dark }) {
  return (
    <TouchableOpacity
      style={[
        styles.mapAction,
        dark && styles.darkMapAction,
        secondary && styles.mapActionSecondary,
        dark && secondary && styles.darkMapActionSecondary,
      ]}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.78}
    >
      {loading ? (
        <ActivityIndicator size="small" color={dark ? DARK_ACCENT : BLUE} />
      ) : (
        <Ionicons name={icon} size={15} color={dark ? DARK_ACCENT : BLUE} />
      )}
      <Text style={[styles.mapActionText, dark && styles.darkText]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function BookingBottomSheet(p) {
  const [activeModal, setActiveModal] = useState(null);
  const dark = p.theme?.background === "#151c24";

  const sheetTranslateY = useRef(new Animated.Value(0)).current;
  const dragStartY = useRef(0);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [isSheetExpanded, setIsSheetExpanded] = useState(true);
  const collapsedOffset = Math.max(0, sheetHeight - 112);
  const isMapSelectionActive = !!p.selectionTarget || !!p.searchOnMapActive;

  useEffect(() => {
    const targetY = isMapSelectionActive
      ? sheetHeight
      : isSheetExpanded
        ? 0
        : collapsedOffset;

    Animated.spring(sheetTranslateY, {
      toValue: targetY,
      useNativeDriver: true,
      speed: 18,
      bounciness: 0,
    }).start();
  }, [
    isMapSelectionActive,
    isSheetExpanded,
    sheetHeight,
    collapsedOffset,
    sheetTranslateY,
  ]);

  const sheetPanResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          !isMapSelectionActive &&
          Math.abs(gesture.dy) > 6 &&
          Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderGrant: () => {
          dragStartY.current = isSheetExpanded ? 0 : collapsedOffset;
        },
        onPanResponderMove: (_, gesture) => {
          if (isMapSelectionActive) return;
          const nextY = Math.max(
            0,
            Math.min(collapsedOffset, dragStartY.current + gesture.dy)
          );
          sheetTranslateY.setValue(nextY);
        },
        onPanResponderRelease: (_, gesture) => {
          if (isMapSelectionActive) return;

          if (gesture.dy < -24 || gesture.vy < -0.35) {
            setIsSheetExpanded(true);
          } else if (gesture.dy > 24 || gesture.vy > 0.35) {
            setIsSheetExpanded(false);
          } else {
            const currentY = dragStartY.current + gesture.dy;
            setIsSheetExpanded(currentY < collapsedOffset / 2);
          }
        },
      }),
    [collapsedOffset, isMapSelectionActive, isSheetExpanded, sheetTranslateY]
  );

  const pickupLabel = splitLocationLabel(p.pickupText, "Choose pickup location");
  const destinationLabel = splitLocationLabel(p.destinationText, "Choose drop-off location");

  const canBook =
    p.hasPickup &&
    p.hasDestination &&
    p.distance > 0 &&
    !p.isCalculatingRoute &&
    !p.routeError &&
    !p.isSubmitting;

  return (
    <Animated.View
      onLayout={(event) => setSheetHeight(event.nativeEvent.layout.height)}
      pointerEvents={p.selectionTarget || p.searchOnMapActive ? "none" : "auto"}
      style={[
        styles.sheet,
        dark && styles.darkSheet,
        {
          height: "35%",
          maxHeight: "35%",
          transform: [{ translateY: sheetTranslateY }],
        },
      ]}
    >
      <View {...sheetPanResponder.panHandlers} style={styles.dragArea}>
        <View style={[styles.handle, dark && styles.darkHandle]} />
        {p.bookingStep === "service" ? (
          <View style={styles.serviceHeading}>
            <Text style={[styles.serviceHeadingTitle, dark && styles.darkText]}>Hi! Anong trip natin?</Text>
          </View>
        ) : (
          <View style={styles.bookingHeading}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.eyebrow, dark && styles.darkMuted]}>MOVEON • PASSENGER</Text>
              <Text style={[styles.bookingTitle, dark && styles.darkText]}>Book a ride</Text>
            </View>
          </View>
        )}
      </View>

      <ScrollView
          style={[styles.scroll, dark && styles.darkScroll]}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          bounces={false}
        >
          {p.bookingStep === "service" ? (
            <>
              <View style={styles.sectionHeading}>
                <Text style={[styles.sectionTitle, dark && styles.darkText]}>Select a service type</Text>
              </View>
              <View style={styles.serviceGrid}>
                <ServiceCard
                  dark={dark}
                  icon="bicycle-outline"
                  title="Motorcycle"
                  detail="Quick solo rides"
                  onPress={() => p.onSelectService("Motorcycle")}
                />
                <ServiceCard
                  dark={dark}
                  icon="car-sport-outline"
                  title="Car"
                  detail="More room to ride"
                  onPress={() => p.onSelectService("Car")}
                />
              </View>

              <View style={styles.recentHeading}>
                <Text style={[styles.recentTitle, dark && styles.darkText]}>Rebook a recent trip</Text>
              </View>
              {p.recentTrips?.length ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.recentTripsRow}
                  nestedScrollEnabled
                >
                  {p.recentTrips.map((trip) => (
                    <RecentTripCard key={trip.id} trip={trip} onRebook={p.onRebookTrip} dark={dark} />
                  ))}
                </ScrollView>
              ) : (
                <View style={[styles.emptyRecent, dark && styles.darkInset]}>
                  <Ionicons name="time-outline" size={19} color="#93A0AD" />
                  <Text style={[styles.emptyRecentText, dark && styles.darkText]}>Your completed trips will appear here.</Text>
                </View>
              )}
            </>
          ) : (
            <>
              <View style={[styles.locationCard, dark && styles.darkCard]}>
                <View style={styles.locationRow}>
                  <View style={styles.locationMarkerColumn}>
                    <View style={styles.pickupMarker} />
                    <View style={styles.locationDottedLine}>
                      <View style={styles.locationDottedLineDot} />
                      <View style={styles.locationDottedLineDot} />
                      <View style={styles.locationDottedLineDot} />
                    </View>
                  </View>
                  <View style={styles.locationCopy}>
                    <View style={styles.locationTitleRow}>
                      <Text style={[styles.pickupLabel, dark && styles.darkText]}>Pickup</Text>
                      <Text style={[styles.locationTitle, dark && styles.darkText]} numberOfLines={1}>
                        {pickupLabel.title}
                      </Text>
                    </View>
                    <Text style={[styles.locationAddress, dark && styles.darkMuted]} numberOfLines={2}>
                      {pickupLabel.subtitle}
                    </Text>
                    <View style={styles.mapActionsRow}>
                      <MapAction
                        dark={dark}
                        icon="navigate-outline"
                        label="Use current location"
                        onPress={p.onUseCurrentLocation}
                        secondary
                        loading={p.isGettingCurrentLocation}
                      />
                      <MapAction
                        dark={dark}
                        icon="search-outline"
                        label="Search on map"
                        onPress={() => p.onSearchLocation("pickup")}
                      />
                      <MapAction
                        dark={dark}
                        icon="map-outline"
                        label="Pin on map"
                        onPress={() => p.onSelectLocation("pickup")}
                      />
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.swapButton, dark && styles.darkSwapButton]}
                  onPress={p.onSwapLocations}
                  disabled={!p.hasPickup || !p.hasDestination}
                  activeOpacity={0.8}
                >
                  <Ionicons name="swap-vertical" size={20} color={dark ? DARK_ACCENT : BLUE} />
                </TouchableOpacity>

                <View style={styles.dropoffRow}>
                  <View style={styles.locationMarkerColumn}>
                    <View style={styles.dropoffMarker} />
                  </View>
                  <View style={styles.locationCopy}>
                    <View style={styles.locationTitleRow}>
                      <Text style={[styles.dropoffLabel, dark && styles.darkText]}>Dropoff</Text>
                      <Text style={[styles.locationTitle, dark && styles.darkText]} numberOfLines={1}>
                        {destinationLabel.title}
                      </Text>
                    </View>
                    <Text style={[styles.locationAddress, dark && styles.darkMuted]} numberOfLines={2}>
                      {destinationLabel.subtitle}
                    </Text>
                    <View style={styles.mapActionsRow}>
                      <MapAction
                        dark={dark}
                        icon="search-outline"
                        label="Search on map"
                        onPress={() => p.onSearchLocation("destination")}
                      />
                      <MapAction
                        dark={dark}
                        icon="map-outline"
                        label="Pin on map"
                        onPress={() => p.onSelectLocation("destination")}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.paymentRow}>
                  <TouchableOpacity
                    style={styles.paymentAction}
                    onPress={() => setActiveModal("payment")}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="cash" size={19} color={dark ? DARK_ACCENT : BLUE} />
                    <Text style={[styles.paymentActionText, dark && styles.darkText]}>{p.paymentMethod || "Cash"}</Text>
                  </TouchableOpacity>
                  <View style={styles.paymentDivider} />
                  <TouchableOpacity
                    style={styles.paymentAction}
                    onPress={() => setActiveModal("promo")}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="ticket" size={18} color={p.appliedPromo ? BLUE : "#8A98A6"} />
                    <Text style={[styles.paymentActionText, dark && styles.darkText]}>
                      {p.appliedPromo ? "Promo ✓" : "Promo"}
                    </Text>
                  </TouchableOpacity>
                  <View style={styles.paymentDivider} />
                  <TouchableOpacity
                    style={styles.paymentAction}
                    onPress={() => setActiveModal("notes")}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="document-text-outline" size={18} color={p.tripNotes ? BLUE : "#8A98A6"} />
                    <Text style={[styles.paymentActionText, dark && styles.darkText]}>
                      {p.tripNotes ? "Notes ✓" : "Notes"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.addOnsHeading}>
                <View style={[styles.addOnsPlus, dark && styles.darkIconSurface]}>
                  <Ionicons name="add" size={21} color={dark ? DARK_ACCENT : BLUE} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.addOnsTitle, dark && styles.darkText]}>Choose More Add-Ons</Text>
                  <Text style={[styles.addOnsSubTitle, dark && styles.darkMuted]}>Optional extras</Text>
                </View>
                <Text style={styles.comingSoonText}>Tap to add</Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.addOnCard,
                  dark && styles.darkCard,
                  p.insurancePlus && styles.addOnCardSelected,
                  dark && p.insurancePlus && styles.darkAddOnCardSelected,
                ]}
                onPress={p.onToggleInsurancePlus}
                activeOpacity={0.8}
              >
                <View style={[styles.addOnIcon, dark && styles.darkIconSurface]}>
                  <Ionicons name="shield-checkmark-outline" size={23} color={dark ? DARK_ACCENT : BLUE} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.addOnTitle, dark && styles.darkText]}>Insurance Plus</Text>
                  <Text style={[styles.addOnSubtitle, dark && styles.darkMuted]}>Request recorded with the ride; coverage provider not yet connected</Text>
                </View>
                <Ionicons
                  name={p.insurancePlus ? "checkbox" : "square-outline"}
                  size={21}
                  color={p.insurancePlus ? BLUE : "#9AA6B2"}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.raincoatCard,
                  dark && styles.darkCard,
                  p.raincoatRequested && styles.addOnCardSelected,
                  dark && p.raincoatRequested && styles.darkAddOnCardSelected,
                ]}
                onPress={p.onToggleRaincoat}
                activeOpacity={0.8}
                disabled={p.selectedService !== "Motorcycle"}
              >
                <View style={[styles.raincoatIcon, dark && styles.darkIconSurface]}>
                  <Ionicons name="bicycle-outline" size={22} color={dark ? DARK_ACCENT : BLUE} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.addOnTitle, dark && styles.darkText]}>Rent-A-Raincoat</Text>
                  <Text style={[styles.addOnSubtitle, dark && styles.darkMuted]}>
                    {p.selectedService === "Motorcycle"
                      ? "Add a raincoat request for your rider"
                      : "Available for Motorcycle rides only"}
                  </Text>
                </View>
                <Text style={[styles.raincoatPrice, dark && styles.darkText]}>₱19.00</Text>
                <Ionicons
                  name={p.raincoatRequested ? "checkbox" : "square-outline"}
                  size={21}
                  color={p.raincoatRequested ? BLUE : "#9AA6B2"}
                />
              </TouchableOpacity>

              <View style={[styles.rainTipCard, dark && styles.darkInset]}>
                <View style={styles.rainTipHeader}>
                  <View style={[styles.rainTipIcon, dark && styles.darkIconSurface]}>
                    <Ionicons name="umbrella-outline" size={23} color={dark ? DARK_ACCENT : BLUE} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rainTipTitle, dark && styles.darkText]}>Add a Rain Tip</Text>
                    <Text style={[styles.rainTipSubtitle, dark && styles.darkMuted]}>Optional amount added to your cash total</Text>
                  </View>
                  {p.rainTip > 0 && (
                    <TouchableOpacity onPress={() => p.onSelectRainTip(0)}>
                      <Text style={[styles.clearTipText, dark && styles.darkAccent]}>Remove</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <View style={styles.tipOptions}>
                  {[20, 30, 50, 100].map((amount) => {
                    const selected = Number(p.rainTip) === amount;
                    return (
                      <TouchableOpacity
                        key={amount}
                        style={[
                      styles.tipOption,
                      dark && styles.darkCard,
                      selected && styles.tipOptionSelected,
                      dark && selected && styles.darkTipOptionSelected,
                    ]}
                        onPress={() => p.onSelectRainTip(selected ? 0 : amount)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.tipOptionText, dark && styles.darkText, selected && styles.tipOptionTextSelected]}>
                          ₱{amount}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.fareSummary, dark && styles.darkDivider]}>
                <View style={styles.fareServiceRow}>
                  <TouchableOpacity
                    style={styles.fareServiceName}
                    onPress={p.onBackToServices}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={p.selectedService === "Car" ? "car-sport-outline" : "bicycle-outline"}
                      size={27}
                      color={dark ? DARK_ACCENT : BLUE}
                    />
                    <Text style={[styles.fareServiceText, dark && styles.darkText]}>{p.selectedService}</Text>
                    <Ionicons name="chevron-forward" size={17} color={dark ? DARK_ACCENT : BLUE} />
                  </TouchableOpacity>
                  <Text style={[styles.fareAmount, dark && styles.darkText]}>
                    {p.distance > 0 && !p.routeError
                      ? "₱" + Number(p.totalFare ?? p.estimatedFare).toFixed(2)
                      : "—"}
                  </Text>
                </View>
                <View style={styles.fareMetaRow}>
                  <Text style={[styles.fareMetaText, dark && styles.darkMuted]}>
                    {p.isCalculatingRoute
                      ? "Calculating road route..."
                      : p.distance > 0
                        ? p.distance.toFixed(2) + " km • " + (p.paymentMethod || "Cash")
                        : "Pin both locations to calculate fare"}
                  </Text>
                  <Text style={[styles.fareRate, dark && styles.darkMuted]}>₱50 base + ₱25/km</Text>
                </View>
                {p.promoDiscount > 0 && (
                  <View style={styles.fareLine}>
                    <Text style={[styles.fareLineLabel, dark && styles.darkMuted]}>Promo discount</Text>
                    <Text style={[styles.fareDiscount, dark && styles.darkDiscount]}>-₱{p.promoDiscount.toFixed(2)}</Text>
                  </View>
                )}
                {p.raincoatRequested && (
                  <View style={styles.fareLine}>
                    <Text style={[styles.fareLineLabel, dark && styles.darkMuted]}>Rent-A-Raincoat</Text>
                    <Text style={[styles.fareLineValue, dark && styles.darkText]}>₱{Number(p.raincoatFee || 19).toFixed(2)}</Text>
                  </View>
                )}
                {p.rainTip > 0 && (
                  <View style={styles.fareLine}>
                    <Text style={[styles.fareLineLabel, dark && styles.darkMuted]}>Rain tip</Text>
                    <Text style={[styles.fareLineValue, dark && styles.darkText]}>₱{Number(p.rainTip).toFixed(2)}</Text>
                  </View>
                )}
                {!!p.appliedPromo && (
                  <Text style={[styles.appliedPromoLabel, dark && styles.darkDiscount]}>Promo applied: {p.appliedPromo.code}</Text>
                )}
                {!!p.routeError && <Text style={[styles.routeError, dark && styles.darkError]}>{p.routeError}</Text>}
              </View>

              <TouchableOpacity
                style={[styles.bookButton, dark && styles.darkBookButton, !canBook && styles.bookButtonDisabled]}
                onPress={p.onConfirmBooking}
                disabled={!canBook}
                activeOpacity={0.85}
              >
                {p.isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.bookButtonText}>Book</Text>
                )}
              </TouchableOpacity>
            </>
          )}
      </ScrollView>

      <Modal
        visible={activeModal !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={0}
        >
          <View style={[styles.modalCard, dark && styles.darkModalCard]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, dark && styles.darkText]}>
                {activeModal === "payment"
                  ? "Payment method"
                  : activeModal === "promo"
                    ? "Apply promo code"
                    : "Trip notes"}
              </Text>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={[styles.modalClose, dark && styles.darkModalClose]}>
                <Ionicons name="close" size={22} color={dark ? "#F8FAFC" : TEXT} />
              </TouchableOpacity>
            </View>

            {activeModal === "payment" && (
              <View style={styles.modalBody}>
                <TouchableOpacity
                  style={[styles.paymentChoiceSelected, dark && styles.darkPaymentChoiceSelected]}
                  onPress={() => {
                    p.onSelectPaymentMethod("Cash");
                    setActiveModal(null);
                  }}
                >
                  <Ionicons name="cash-outline" size={22} color={dark ? DARK_ACCENT : BLUE} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalOptionTitle, dark && styles.darkText]}>Cash</Text>
                    <Text style={[styles.modalOptionSubtitle, dark && styles.darkMuted]}>Pay the driver after the ride</Text>
                  </View>
                  <Ionicons name="checkmark-circle" size={21} color={dark ? DARK_ACCENT : BLUE} />
                </TouchableOpacity>
                <View style={[styles.paymentChoiceDisabled, dark && styles.darkPaymentChoiceDisabled]}>
                  <Ionicons name="card-outline" size={22} color="#A3ADB8" />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalOptionTitleDisabled, dark && styles.darkMuted]}>GCash / Card</Text>
                    <Text style={[styles.modalOptionSubtitle, dark && styles.darkMuted]}>Online payment is not connected yet</Text>
                  </View>
                  <Text style={[styles.comingSoonText, dark && styles.darkMuted]}>Unavailable</Text>
                </View>
              </View>
            )}

            {activeModal === "promo" && (
              <View style={styles.modalBody}>
                <Text style={[styles.modalDescription, dark && styles.darkMuted]}>
                  Enter an active Moveon promo code. The discount is applied to the ride fare.
                </Text>
                <TextInput
                  style={[styles.modalInput, dark && styles.darkModalInput]}
                  value={p.promoCodeInput}
                  onChangeText={p.onChangePromoCode}
                  placeholder="Enter promo code"
                  placeholderTextColor="#84909C"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  editable={!p.isApplyingPromo}
                />
                {!!p.promoStatus && (
                  <Text style={[
                    styles.promoStatus,
                    p.appliedPromo
                      ? (dark ? styles.darkPromoSuccess : styles.promoStatusSuccess)
                      : (dark ? styles.darkPromoError : styles.promoStatusError),
                  ]}>
                    {p.promoStatus}
                  </Text>
                )}
                <View style={styles.modalButtonRow}>
                  {!!p.appliedPromo && (
                    <TouchableOpacity style={[styles.modalSecondaryButton, dark && styles.darkModalSecondaryButton]} onPress={p.onRemovePromo}>
                      <Text style={[styles.modalSecondaryText, dark && styles.darkText]}>Remove</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.modalPrimaryButton, dark && styles.darkModalPrimaryButton]}
                    onPress={p.onApplyPromo}
                    disabled={p.isApplyingPromo}
                    activeOpacity={0.85}
                  >
                    {p.isApplyingPromo ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.modalPrimaryText}>Apply code</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {activeModal === "notes" && (
              <View style={styles.modalBody}>
                <Text style={[styles.modalDescription, dark && styles.darkMuted]}>
                  Add a short instruction for your driver, such as a landmark or pickup reminder.
                </Text>
                <TextInput
                  style={[styles.modalInput, styles.notesInput, dark && styles.darkModalInput]}
                  value={p.tripNotes}
                  onChangeText={p.onChangeTripNotes}
                  placeholder="Example: Wait near the main gate."
                  placeholderTextColor="#84909C"
                  multiline
                  maxLength={250}
                  textAlignVertical="top"
                />
                <Text style={[styles.notesCount, dark && styles.darkMuted]}>{(p.tripNotes || "").length}/250</Text>
                <TouchableOpacity
                  style={[styles.modalPrimaryButton, dark && styles.darkModalPrimaryButton]}
                  onPress={() => setActiveModal(null)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.modalPrimaryText}>Save notes</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 27,
    borderTopRightRadius: 27,
    borderTopWidth: 1,
    borderColor: BORDER,
    paddingTop: 7,
    paddingBottom: 8,
    elevation: 22,
    shadowColor: "#000000",
    shadowOpacity: 0.15,
    shadowRadius: 17,
    shadowOffset: { width: 0, height: -5 },
    zIndex: 20,
    overflow: "hidden",
  },
  darkText: { color: "#E2E8ED" },
  darkMuted: { color: "#A1ADB9" },
  darkAccent: { color: "#8AB3C7" },
  darkDiscount: { color: "#9BCBA7" },
  darkError: { color: "#DFA6A6" },
  darkModalCard: { backgroundColor: "#202B36", borderColor: "#3A4653", borderTopWidth: 1 },
  darkModalClose: { backgroundColor: "#303C48" },
  darkPaymentChoiceSelected: { backgroundColor: "#293D49", borderColor: "#719FB7" },
  darkPaymentChoiceDisabled: { backgroundColor: "#242F39", borderColor: "#3A4653" },
  darkModalInput: { backgroundColor: "#26323E", borderColor: "#45525F", color: "#E2E8ED" },
  darkModalSecondaryButton: { backgroundColor: "#26323E", borderColor: "#45525F" },
  darkModalPrimaryButton: { backgroundColor: "#4A819B" },
  darkPromoSuccess: { color: "#9BCBA7" },
  darkPromoError: { color: "#DFA6A6" },
  darkSheet: { backgroundColor: "#151C24", borderColor: "#3A4653" },
  darkScroll: { backgroundColor: "#151C24" },
  darkCard: { backgroundColor: "#222D38", borderColor: "#3A4653" },
  darkServiceCard: { backgroundColor: "#293641", borderColor: "#3A4653", borderWidth: 1 },
  darkAddOnCardSelected: { backgroundColor: "#2B3D49", borderColor: "#719FB7" },
  darkServiceIcon: { backgroundColor: "#354450" },
  darkIconSurface: { backgroundColor: "#354450", borderColor: "#45525F" },
  darkMapAction: { backgroundColor: "#2B3945" },
  darkMapActionSecondary: { backgroundColor: "#222D38", borderColor: "#45525F" },
  darkSwapButton: { backgroundColor: "#2B3945", borderColor: "#45525F" },
  darkHandle: { backgroundColor: "#687784" },
  darkTipOptionSelected: { backgroundColor: "#4A819B", borderColor: "#4A819B" },
  darkBookButton: { backgroundColor: "#4A819B" },
  darkInset: { backgroundColor: "#2A3540" },
  darkDivider: { borderTopColor: "#3A4653" },
  dragArea: { paddingHorizontal: 20 },
  handle: { width: 38, height: 4, borderRadius: 5, backgroundColor: "#CBD5E1", alignSelf: "center", marginBottom: 9 },
  serviceHeading: {
    minHeight: 55,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E8EDF2",
  },
  serviceHeadingTitle: { color: TEXT, fontSize: 17, fontWeight: "800", letterSpacing: -0.35 },
  closeButton: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  bookingHeading: { minHeight: 42, flexDirection: "row", alignItems: "center", paddingBottom: 8 },
  eyebrow: { color: BLUE, fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  bookingTitle: { color: TEXT, fontSize: 18, fontWeight: "900", marginTop: 3 },
  collapsedRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 10 },
  collapsedTitle: { color: TEXT, fontSize: 16, fontWeight: "900" },
  collapsedSubtitle: { color: MUTED, fontSize: 11, marginTop: 3 },
  collapsedArrow: { width: 39, height: 39, borderRadius: 20, backgroundColor: PALE_BLUE, alignItems: "center", justifyContent: "center" },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 15, paddingTop: 9, paddingBottom: 14 },
  sectionHeading: { marginBottom: 8 },
  sectionTitle: { color: MUTED, fontSize: 13, fontWeight: "700" },
  serviceGrid: { flexDirection: "row", gap: 9 },
  serviceCard: {
    flex: 1,
    minHeight: 104,
    borderRadius: 16,
    backgroundColor: PALE_BLUE,
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  serviceIcon: { width: 48, height: 48, borderRadius: 15, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", marginBottom: 6 },
  serviceName: { color: TEXT, fontSize: 13, fontWeight: "800" },
  serviceDetail: { color: MUTED, fontSize: 10, marginTop: 2 },
  recentHeading: { marginTop: 14, marginBottom: 8 },
  recentTitle: { color: MUTED, fontSize: 15, fontWeight: "800" },
  recentTripsRow: { gap: 12, paddingBottom: 3 },
  recentTripCard: { width: 285, borderRadius: 18, borderWidth: 1, borderColor: BORDER, backgroundColor: "#FFFFFF", overflow: "hidden" },
  recentTripHeader: { minHeight: 62, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: BORDER },
  recentTripService: { flexDirection: "row", alignItems: "center", gap: 9 },
  recentTripIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: PALE_BLUE, alignItems: "center", justifyContent: "center" },
  recentTripServiceText: { color: TEXT, fontSize: 14, fontWeight: "900" },
  rebookButton: { flexDirection: "row", alignItems: "center", gap: 5 },
  rebookText: { color: BLUE, fontSize: 13, fontWeight: "900" },
  recentTripLocations: { padding: 13, backgroundColor: "#F5FAFD", gap: 13 },
  recentTripLine: { flexDirection: "row", alignItems: "center", gap: 10 },
  recentPickupDot: { width: 13, height: 13, borderRadius: 7, borderWidth: 3, borderColor: BLUE, backgroundColor: "#FFFFFF" },
  recentDropDot: { width: 13, height: 13, borderRadius: 7, backgroundColor: "#E87936" },
  recentTripAddress: { flex: 1, color: TEXT, fontSize: 12, fontWeight: "700" },
  emptyRecent: { minHeight: 58, borderRadius: 14, backgroundColor: "#F5F8FA", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  emptyRecentText: { color: MUTED, fontSize: 12 },
  locationCard: { borderRadius: 16, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: BORDER, padding: 12, paddingBottom: 0, elevation: 0, shadowOpacity: 0 },
  locationRow: { flexDirection: "row", alignItems: "flex-start", minHeight: 92 },
  locationMarkerColumn: { width: 22, alignItems: "center", paddingTop: 5 },
  pickupMarker: { width: 16, height: 16, borderRadius: 9, borderWidth: 4, borderColor: BLUE, backgroundColor: "#FFFFFF" },
  locationDottedLine: { height: 29, alignItems: "center", justifyContent: "space-between", paddingVertical: 2 },
  locationDottedLineDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: "#AAB5C0" },
  locationCopy: { flex: 1, minWidth: 0, paddingRight: 48 },
  locationTitleRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 7 },
  pickupLabel: { color: BLUE, fontSize: 13, fontWeight: "900" },
  dropoffLabel: { color: "#E87936", fontSize: 13, fontWeight: "900" },
  locationTitle: { color: TEXT, fontSize: 14, fontWeight: "900", flexShrink: 1 },
  locationAddress: { color: MUTED, fontSize: 12, lineHeight: 16, marginTop: 4 },
  mapActionsRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 8, marginBottom: 12 },
  mapAction: { minHeight: 31, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingHorizontal: 9, borderRadius: 10, backgroundColor: PALE_BLUE },
  mapActionSecondary: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: BORDER },
  mapActionText: { color: TEXT, fontSize: 10, fontWeight: "800" },
  swapButton: { position: "absolute", right: 9, top: 68, width: 37, height: 37, borderRadius: 19, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: BORDER, alignItems: "center", justifyContent: "center", zIndex: 2, elevation: 3 },
  dropoffRow: { flexDirection: "row", alignItems: "flex-start", minHeight: 86, paddingTop: 9, borderTopWidth: 1, borderTopColor: "#F0F2F5" },
  dropoffMarker: { width: 15, height: 15, borderRadius: 9, backgroundColor: "#E87936", borderWidth: 2, borderColor: "#FFFFFF", marginTop: 1 },
  paymentRow: { minHeight: 46, marginTop: 2, borderTopWidth: 1, borderTopColor: "#EDF1F4", flexDirection: "row", alignItems: "center", justifyContent: "space-around", elevation: 0, shadowOpacity: 0 },
  paymentAction: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  paymentActionText: { color: TEXT, fontSize: 14, fontWeight: "800" },
  paymentActionDisabled: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, opacity: 0.75 },
  paymentActionDisabledText: { color: TEXT, fontSize: 14, fontWeight: "800" },
  paymentDivider: { width: 1, height: 24, backgroundColor: BORDER },
  addOnsHeading: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 17, marginBottom: 10 },
  addOnsPlus: { width: 36, height: 36, borderRadius: 18, backgroundColor: PALE_BLUE, borderWidth: 1, borderColor: "#CBE8F7", alignItems: "center", justifyContent: "center" },
  addOnsTitle: { color: TEXT, fontSize: 14, fontWeight: "900" },
  addOnsSubTitle: { color: MUTED, fontSize: 10, marginTop: 2 },
  comingSoonText: { color: "#8B99A6", fontSize: 10, fontWeight: "800" },
  addOnCard: { minHeight: 62, borderRadius: 15, borderWidth: 1, borderColor: BORDER, backgroundColor: "#F8FAFC", flexDirection: "row", alignItems: "center", paddingHorizontal: 11, gap: 10 },
  addOnCardSelected: { borderColor: "#7CC7EB", backgroundColor: "#EFF9FE" },
  addOnIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: PALE_BLUE, alignItems: "center", justifyContent: "center" },
  addOnTitle: { color: TEXT, fontSize: 13, fontWeight: "900" },
  addOnSubtitle: { color: MUTED, fontSize: 10, marginTop: 3 },
  raincoatCard: { minHeight: 60, borderRadius: 15, borderWidth: 1, borderColor: BORDER, backgroundColor: "#FFFFFF", flexDirection: "row", alignItems: "center", paddingHorizontal: 10, gap: 9, marginTop: 8 },
  raincoatIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: PALE_BLUE, alignItems: "center", justifyContent: "center" },
  raincoatPrice: { color: TEXT, fontSize: 12, fontWeight: "900" },
  rainTipCard: { backgroundColor: "#F7FAFC", borderRadius: 16, padding: 12, marginTop: 13 },
  rainTipHeader: { flexDirection: "row", alignItems: "center", gap: 9 },
  rainTipIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: PALE_BLUE, alignItems: "center", justifyContent: "center" },
  rainTipTitle: { color: TEXT, fontSize: 14, fontWeight: "900" },
  rainTipSubtitle: { color: MUTED, fontSize: 11, marginTop: 3 },
  tipOptions: { flexDirection: "row", gap: 7, marginTop: 12 },
  tipOption: { flex: 1, minHeight: 35, borderRadius: 10, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: BORDER, alignItems: "center", justifyContent: "center" },
  tipOptionSelected: { backgroundColor: BLUE, borderColor: BLUE },
  tipOptionText: { color: TEXT, fontSize: 12, fontWeight: "800" },
  tipOptionTextSelected: { color: "#FFFFFF" },
  clearTipText: { color: BLUE, fontSize: 11, fontWeight: "900" },
  fareSummary: { marginTop: 15, paddingTop: 14, paddingBottom: 10, borderTopWidth: 1, borderTopColor: BORDER },
  fareServiceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  fareServiceName: { flexDirection: "row", alignItems: "center", gap: 8 },
  fareServiceText: { color: TEXT, fontSize: 15, fontWeight: "900" },
  fareAmount: { color: TEXT, fontSize: 22, fontWeight: "900" },
  fareMetaRow: { marginTop: 4, flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 5 },
  fareMetaText: { color: MUTED, fontSize: 10 },
  fareRate: { color: MUTED, fontSize: 10 },
  fareLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
  fareLineLabel: { color: MUTED, fontSize: 11 },
  fareLineValue: { color: TEXT, fontSize: 11, fontWeight: "800" },
  fareDiscount: { color: "#16804A", fontSize: 11, fontWeight: "800" },
  appliedPromoLabel: { color: "#16804A", fontSize: 11, fontWeight: "800", marginTop: 7 },
  routeError: { color: "#C83D3D", fontSize: 11, marginTop: 7 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(15, 23, 42, 0.45)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 25, borderTopRightRadius: 25, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, maxHeight: "80%" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  modalTitle: { color: TEXT, fontSize: 18, fontWeight: "900" },
  modalClose: { width: 35, height: 35, borderRadius: 18, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  modalBody: { gap: 12 },
  modalDescription: { color: MUTED, fontSize: 13, lineHeight: 18 },
  paymentChoiceSelected: { minHeight: 66, borderRadius: 15, borderWidth: 1.5, borderColor: "#7CC7EB", backgroundColor: "#EFF9FE", flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 11 },
  paymentChoiceDisabled: { minHeight: 66, borderRadius: 15, borderWidth: 1, borderColor: BORDER, backgroundColor: "#F8FAFC", flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 11 },
  modalOptionTitle: { color: TEXT, fontSize: 14, fontWeight: "900" },
  modalOptionTitleDisabled: { color: "#84909C", fontSize: 14, fontWeight: "900" },
  modalOptionSubtitle: { color: MUTED, fontSize: 11, marginTop: 3 },
  modalInput: { minHeight: 48, borderRadius: 13, borderWidth: 1, borderColor: BORDER, paddingHorizontal: 13, color: TEXT, fontSize: 14, backgroundColor: "#FFFFFF" },
  notesInput: { minHeight: 112, paddingTop: 12 },
  notesCount: { color: MUTED, fontSize: 11, textAlign: "right", marginTop: -7 },
  promoStatus: { fontSize: 12, lineHeight: 16 },
  promoStatusSuccess: { color: "#16804A" },
  promoStatusError: { color: "#C83D3D" },
  modalButtonRow: { flexDirection: "row", gap: 9, justifyContent: "flex-end" },
  modalPrimaryButton: { minHeight: 46, borderRadius: 13, backgroundColor: BLUE, alignItems: "center", justifyContent: "center", paddingHorizontal: 18, flex: 1 },
  modalPrimaryText: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  modalSecondaryButton: { minHeight: 46, borderRadius: 13, borderWidth: 1, borderColor: BORDER, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  modalSecondaryText: { color: TEXT, fontSize: 14, fontWeight: "800" },
  bookButton: { minHeight: 54, borderRadius: 15, backgroundColor: BLUE, alignItems: "center", justifyContent: "center", marginTop: 10, elevation: 2 },
  bookButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "900" },
  bookButtonDisabled: { opacity: 0.42 },
});
