import React, { useMemo } from "react";
import { ActivityIndicator, PanResponder, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const BLUE = "#0284C7";
const PALE = "#E0F2FE";

function Action({ icon, label, onPress, loading, theme, secondary }) {
  return <TouchableOpacity style={[s.action, secondary ? {backgroundColor:theme.surface,borderColor:theme.border,borderWidth:1} : {backgroundColor:PALE}]} onPress={onPress} disabled={loading} activeOpacity={0.8}>
    {loading ? <ActivityIndicator size="small" color={BLUE}/> : <Ionicons name={icon} size={16} color={BLUE}/>}
    <Text style={[s.actionText,{color:theme.text}]}>{label}</Text>
  </TouchableOpacity>;
}

export default function BookingBottomSheet(p) {
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_,g) => Math.abs(g.dy)>8,
    onPanResponderRelease: (_,g) => { if(g.dy < -24) p.onToggleExpanded(true); if(g.dy > 24) p.onToggleExpanded(false); }
  }),[p.onToggleExpanded]);
  const canBook = p.hasPickup && p.hasDestination && p.distance>0 && !p.isCalculatingRoute && !p.routeError && !p.isSubmitting;

  return <View style={[s.sheet,{backgroundColor:p.theme.surface,borderColor:p.theme.border,maxHeight:p.sheetExpanded?"84%":112}]}>
    <View {...pan.panHandlers} style={s.dragArea}>
      <View style={[s.handle,{backgroundColor:p.theme.muted+"66"}]}/>
      <TouchableOpacity style={s.heading} activeOpacity={0.85} onPress={()=>p.onToggleExpanded(!p.sheetExpanded)}>
        <View style={{flex:1}}>
          <Text style={s.eyebrow}>MOVEON • PASSENGER</Text>
          <Text style={[s.title,{color:p.theme.text}]}>{p.sheetExpanded ? (p.bookingStep==="service"?"Hi! Asa ta padulong?":"Book a ride") : "Choose a ride"}</Text>
          {!p.sheetExpanded && <Text style={[s.subtitle,{color:p.theme.muted}]}>Swipe up to select your service and set your trip</Text>}
        </View>
        <View style={s.expand}><Ionicons name={p.sheetExpanded?"chevron-down":"chevron-up"} size={22} color={BLUE}/></View>
      </TouchableOpacity>
    </View>
    {p.sheetExpanded && <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" bounces={false}>
      {p.bookingStep==="service" ? <>
        <Text style={[s.section,{color:p.theme.muted}]}>Select a service type</Text>
        <View style={s.grid}>
          <TouchableOpacity style={s.serviceCard} onPress={()=>p.onSelectService("Motorcycle")} activeOpacity={0.8}>
            <View style={s.serviceIcon}><Ionicons name="bicycle-outline" size={42} color={BLUE}/></View>
            <Text style={[s.serviceName,{color:p.theme.text}]}>Motorcycle</Text>
            <Text style={[s.serviceDesc,{color:p.theme.muted}]}>Quick solo rides</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.serviceCard} onPress={()=>p.onSelectService("Car")} activeOpacity={0.8}>
            <View style={s.serviceIcon}><Ionicons name="car-sport-outline" size={42} color={BLUE}/></View>
            <Text style={[s.serviceName,{color:p.theme.text}]}>Car</Text>
            <Text style={[s.serviceDesc,{color:p.theme.muted}]}>More room to ride</Text>
          </TouchableOpacity>
        </View>
        <Text style={[s.hint,{color:p.theme.muted}]}>Choose your ride type to continue to pickup and drop-off.</Text>
      </> : <>
        <View style={s.locationHeader}><View style={{flex:1}}><Text style={[s.section,{color:p.theme.text}]}>Set your trip locations</Text><Text style={[s.hint,{color:p.theme.muted}]}>Pin both points before booking</Text></View>
          <TouchableOpacity style={s.change} onPress={p.onBackToServices}><Text style={s.changeText}>Change ride</Text></TouchableOpacity>
        </View>
        <View style={[s.locationCard,{borderColor:p.theme.border,backgroundColor:p.theme.surface}]}>
          <View style={s.locationRow}><View style={s.markerColumn}><View style={s.pickupMarker}/><View style={[s.markerLine,{backgroundColor:p.theme.border}]}/></View>
            <View style={s.locationCopy}><Text style={s.pickupLabel}>PICKUP</Text><Text style={[s.locationValue,{color:p.theme.text}]} numberOfLines={2}>{p.pickupText||"Choose your pickup point"}</Text>
              <View style={s.actions}><Action icon="navigate-outline" label="Use current location" onPress={p.onUseCurrentLocation} loading={p.isGettingCurrentLocation} theme={p.theme} secondary/><Action icon="map-outline" label="Pin on map" onPress={()=>p.onSelectLocation("pickup")} theme={p.theme}/></View>
            </View>
          </View>
          <View style={[s.divider,{backgroundColor:p.theme.border}]}/>
          <View style={s.locationRow}><View style={s.markerColumn}><View style={s.dropMarker}/></View>
            <View style={s.locationCopy}><Text style={s.dropLabel}>DROP-OFF</Text><Text style={[s.locationValue,{color:p.theme.text}]} numberOfLines={2}>{p.destinationText||"Search or pin your destination"}</Text>
              <View style={s.actions}><Action icon="map-outline" label="Pin on map" onPress={()=>p.onSelectLocation("destination")} theme={p.theme}/></View>
            </View>
          </View>
          <TouchableOpacity style={[s.swap,{borderColor:p.theme.border}]} onPress={p.onSwapLocations} disabled={!p.hasPickup||!p.hasDestination}><Ionicons name="swap-vertical" size={18} color={BLUE}/><Text style={s.swapText}>Swap pickup and drop-off</Text></TouchableOpacity>
        </View>
        <View style={s.routeCard}>{p.isCalculatingRoute?<ActivityIndicator color={BLUE}/>:<Ionicons name="navigate-circle-outline" size={24} color={BLUE}/>}<View style={{flex:1}}><Text style={[s.routeTitle,{color:p.theme.text}]}>{p.isCalculatingRoute?"Calculating road route...":p.distance>0?"Route calculated":"Route and fare"}</Text><Text style={[s.hint,{color:p.theme.muted}]}>{p.routeError?"Could not calculate this route.":p.distance>0?p.distance.toFixed(2)+" km via Mapbox":"Pin both locations to calculate your fare."}</Text></View></View>
        {!!p.routeError && <Text style={s.error}>{p.routeError}</Text>}
        <View style={[s.fareCard,{borderColor:p.theme.border,backgroundColor:p.theme.surface}]}><View style={s.fareTop}><View><Text style={[s.fareLabel,{color:p.theme.muted}]}>ESTIMATED FARE</Text><Text style={[s.fareNote,{color:p.theme.muted}]}>Cash payment after the ride</Text></View><Text style={[s.fareAmount,{color:p.theme.text}]}>{p.distance>0&&!p.routeError?"₱"+p.estimatedFare.toFixed(2):"—"}</Text></View><Text style={[s.fareNote,{color:p.theme.muted}]}>₱50 base fare + ₱25 per road kilometer</Text></View>
        <TouchableOpacity style={[s.book,!canBook&&s.disabled]} onPress={p.onConfirmBooking} disabled={!canBook} activeOpacity={0.85}>{p.isSubmitting?<ActivityIndicator color="#FFFFFF"/>:<><Text style={s.bookText}>Book {p.selectedService}</Text><Ionicons name="arrow-forward" size={19} color="#FFFFFF"/></>}</TouchableOpacity>
      </>}
    </ScrollView>}
  </View>;
}

const s=StyleSheet.create({
 sheet:{position:"absolute",left:0,right:0,bottom:0,borderTopLeftRadius:26,borderTopRightRadius:26,borderTopWidth:1,paddingTop:8,paddingBottom:14,elevation:20,shadowColor:"#000",shadowOpacity:.14,shadowRadius:18,shadowOffset:{width:0,height:-5},zIndex:20,overflow:"hidden"},
 dragArea:{paddingHorizontal:20,paddingBottom:10},handle:{width:42,height:5,borderRadius:5,alignSelf:"center",marginBottom:9},
 heading:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},eyebrow:{fontSize:9,fontWeight:"900",letterSpacing:1,color:BLUE},title:{fontSize:20,fontWeight:"900",marginTop:3},subtitle:{fontSize:11,marginTop:3},
 expand:{width:38,height:38,borderRadius:19,backgroundColor:PALE,alignItems:"center",justifyContent:"center",marginLeft:12},scroll:{flexGrow:0},content:{paddingHorizontal:18,paddingTop:5,paddingBottom:18},
 section:{fontSize:16,fontWeight:"900"},grid:{flexDirection:"row",gap:12,marginTop:16},serviceCard:{flex:1,minHeight:166,borderRadius:20,borderWidth:1,borderColor:"#CBEAF8",backgroundColor:PALE,alignItems:"center",justifyContent:"center",padding:14},
 serviceIcon:{width:76,height:76,borderRadius:24,backgroundColor:"#FFFFFF",alignItems:"center",justifyContent:"center",marginBottom:11},serviceName:{fontSize:15,fontWeight:"900"},serviceDesc:{fontSize:10,marginTop:4},
 hint:{fontSize:11,lineHeight:16,marginTop:5},locationHeader:{flexDirection:"row",alignItems:"center",marginBottom:12},change:{paddingHorizontal:10,paddingVertical:8,borderRadius:12,backgroundColor:PALE},changeText:{color:BLUE,fontSize:10,fontWeight:"900"},
 locationCard:{borderWidth:1,borderRadius:19,padding:13},locationRow:{flexDirection:"row",alignItems:"flex-start",gap:12},markerColumn:{width:16,alignItems:"center",paddingTop:4},pickupMarker:{width:14,height:14,borderRadius:7,borderWidth:3,borderColor:BLUE,backgroundColor:"#FFF"},dropMarker:{width:14,height:14,borderRadius:7,backgroundColor:"#E87936",borderWidth:2,borderColor:"#FFF"},markerLine:{width:2,height:42,marginTop:5},
 locationCopy:{flex:1,minWidth:0},pickupLabel:{fontSize:10,fontWeight:"900",letterSpacing:.7,marginBottom:4,color:BLUE},dropLabel:{fontSize:10,fontWeight:"900",letterSpacing:.7,marginBottom:4,color:"#E87936"},locationValue:{fontSize:13,lineHeight:18,fontWeight:"800"},
 actions:{flexDirection:"row",flexWrap:"wrap",gap:7,marginTop:10},action:{minHeight:35,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingHorizontal:10,borderRadius:11},actionText:{fontSize:10,fontWeight:"800"},divider:{height:1,marginVertical:13,marginLeft:27},
 swap:{minHeight:38,borderTopWidth:1,marginTop:12,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:7},swapText:{fontSize:11,fontWeight:"800",color:BLUE},
 routeCard:{flexDirection:"row",alignItems:"center",gap:10,borderRadius:15,padding:12,marginTop:12,backgroundColor:PALE},routeTitle:{fontSize:12,fontWeight:"900"},error:{color:"#D64545",fontSize:10,marginTop:7},
 fareCard:{borderWidth:1,borderRadius:15,padding:13,marginTop:12},fareTop:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},fareLabel:{fontSize:9,fontWeight:"900",letterSpacing:.8},fareNote:{fontSize:10,marginTop:4},fareAmount:{fontSize:25,fontWeight:"900"},
 book:{minHeight:52,borderRadius:16,backgroundColor:BLUE,marginTop:13,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:9},bookText:{color:"#FFF",fontSize:15,fontWeight:"900"},disabled:{opacity:.4}
});
