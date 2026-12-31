// Radio Hub hover and tap hints. Dotted terms explain themselves; the glossary is shared with RF Bench Lab.
(function(){
'use strict';
const GL={
wavelength:["Wavelength","The length of one complete wave, peak to peak. λ = 300 ÷ MHz. At 146 MHz one wave is about 2 m long. Antennas are sized as fractions of it."],
frequency:["Frequency","How many waves pass each second. 1 MHz is one million per second. Higher frequency means shorter waves."],
band:["Band","A frequency range set aside for one service. Hams may only transmit inside ham bands. LMR uses separate Part 90 ranges."],
dipole:["Half-wave dipole","The basic antenna. A wire one half wavelength long, fed in the middle. Gain about 2.15 dBi. Feedpoint about 73 Ω."],
quarterwave:["Quarter-wave antenna","One vertical element a quarter wavelength long, over radials or a metal surface. The whip on most handhelds and mobiles is based on it."],
ratio:["Power ratio","How many times bigger P2 is than P1. Decibels are this same ratio on a log scale."],
db:["Decibel (dB)","A ratio, not an amount. +3 dB doubles power, +10 dB is ten times, −3 dB halves it. Because it is logarithmic, you add dB instead of multiplying."],
dbm:["dBm","Power compared to 1 milliwatt. 0 dBm = 1 mW. 30 dBm = 1 W. 37 dBm = 5 W, your FT-60 on high. Receivers work near −120 dBm, a millionth of a billionth of a watt."],
dbi:["dBi","Antenna gain compared to an imaginary isotropic antenna that radiates equally in every direction. Gain comes from focusing energy, not creating it."],
dbd:["dBd","Antenna gain compared to a half-wave dipole. dBi = dBd + 2.15. A spec quoted in dBi looks 2.15 dB better for the same antenna."],
resistance:["Resistance (R)","The part of impedance that uses up energy. In an antenna, resistance is where power leaves as radio waves."],
reactance:["Reactance (X)","The part of impedance that stores energy and hands it back each cycle instead of using it. Positive is inductive, negative is capacitive. At resonance X is zero."],
impedance:["Impedance","Total opposition to AC current, in ohms. Written R + jX: resistance plus reactance. Power transfers best when the load matches the line."],
power:["Power (watts)","Energy per second. P = E × I. Transmitter output is measured in watts or dBm."],
voltage:["Voltage (E)","Electrical pressure that pushes current. A mobile radio runs on about 13.8 V DC."],
current:["Current (I)","The flow of electric charge, in amps. A 50 W mobile can draw 10 A or more while transmitting."],
ohm:["Ohm's law","E = I × R. Voltage equals current times resistance. Rearrange it to find any one value from the other two."],
period:["Period","Time for one complete wave. Period = 1 ÷ frequency. At 100 MHz one cycle takes 10 nanoseconds."],
vpeak:["Peak voltage","The highest voltage the wave reaches across a 50 Ω load. Power follows voltage squared, so double the voltage is four times the power."],
sumdb:["A + B vs A alone","How strong the combined signal is compared with A by itself. 0 dB means no change. Positive is a boost. Negative is a fade."],
bstrength:["Signal B strength","B's voltage as a percentage of A. A reflection off a building is usually weaker than the direct signal."],
phase:["Phase","Where a wave is in its cycle, in degrees. 360° is one full cycle. Two equal waves 0° apart add. 180° apart they cancel."],
pathdiff:["Path difference","How much farther one copy of the signal traveled than the other. Each extra wavelength of distance equals 360° of phase."],
beat:["Beating","Two signals at slightly different frequencies drift in and out of phase. Their sum pulses between boost and fade."],
multipath:["Multipath","The same signal arriving by more than one route, such as direct and bounced off a building. The copies add or cancel depending on phase."],
picket:["Picket fencing","Rapid flutter on a moving VHF/UHF signal caused by multipath. Every half wavelength of travel swaps adding for canceling."],
phasor:["Phasor","An arrow that stands for a wave. Length is strength. Angle is phase. Adding two waves is adding their arrows tip to tail."],
spaceview:["Space view","A snapshot of the wave stretched out through the air, against a real ruler. This shows wavelength."],
scopeview:["Scope view","What an oscilloscope at one spot would show: voltage rising and falling over time. This shows period."],
z0:["Characteristic impedance (Z0)","The impedance a coax is built to have, set by its conductor sizes and insulation. Radio coax is 50 Ω. Cable TV uses 75 Ω."],
coax:["Coax / feedline","The cable between radio and antenna: a center wire inside a shield. Every foot loses some power, more at higher frequencies."],
coaxtype:["Coax type","Thicker, better-built coax loses less. RG-58 is thin and lossy. LMR-400 is thick and low-loss, common at repeater sites."],
coaxloss:["Coax loss","Power lost as heat in the cable, in dB. It grows with length and frequency. 3 dB of loss throws away half your power."],
gamma:["Reflection coefficient |Γ|","The fraction of voltage that bounces back from the load. 0 means a perfect match. 1 means everything reflects."],
swr:["SWR","Standing wave ratio. Compares the voltage peaks and valleys on the line. 1:1 is a perfect match. Under 1.5:1 is good. Many solid-state radios cut power as SWR climbs past about 2:1."],
swrradio:["SWR at the radio","What a meter at the radio end would read. Coax loss hides reflections, so this reads better than the antenna's real SWR."],
returnloss:["Return loss","How far below forward power the reflection is, in dB. Bigger is better. 20 dB means only 1% comes back. Analyzers often report this instead of SWR."],
reflected:["Reflected power","The share of forward power that bounces back toward the radio. Equal to |Γ|²."],
mismatch:["Mismatch loss","Power the antenna turns away because of the mismatch, in dB. At 2:1 it is only about 0.5 dB."],
radiated:["Power radiated","Power that reaches the antenna and leaves as radio waves, after coax loss and reflection. Simplified: ignores re-reflections."],
forward:["Forward wave","Energy traveling from the radio toward the antenna."],
reflectedwave:["Reflected wave","Energy bounced back from a mismatched antenna toward the radio."],
standingwave:["Standing wave","The pattern made when forward and reflected waves overlap. Peaks and valleys stay in fixed places on the line instead of traveling."],
envelope:["Standing-wave envelope","The outline of the highest voltage at each spot on the line. Flat means matched. Lumpy means mismatched. Peak ÷ valley = SWR."],
txpower:["Transmit power","RF power out of the radio. FT-60 high is 5 W. A typical mobile is 25 to 50 W."],
resonance:["Resonant frequency","Where the antenna's reactance cancels to zero. SWR is usually lowest there. A shorter element resonates higher."],
anttype:["Antenna type","Changes the feedpoint resistance, which sets the best SWR possible at resonance on 50 Ω coax."],
target:["Target frequency","The frequency you want to use. You trim the antenna until resonance lands here."],
trim:["Element length / trim","Cutting the element shorter raises resonance. Longer lowers it. Cut long first. You cannot add metal back."],
bw21:["2:1 bandwidth","The span of frequencies where SWR stays at or below 2:1. Wider is more forgiving."],
sweep:["Sweep","Measuring SWR at many frequencies in a row and plotting it. The dip shows where the antenna is resonant."],
nanovna:["NanoVNA / Site Master","Antenna and cable analyzers. NanoVNA is a hobby vector network analyzer around $70. Site Master is the Anritsu tool LMR techs use to sweep antennas and find cable faults."],
netgain:["Net gain","Antenna gain minus feedline loss. Positive means the antenna adds more than the coax takes away."],
erp:["ERP","Effective radiated power. Transmit power × net gain, compared to a dipole. It is what the signal looks like in the antenna's best direction."],
eirp:["EIRP","Like ERP but compared to an isotropic antenna. EIRP = ERP × 1.64, or +2.15 dB."],
feedpoint:["Feedpoint","Where the coax connects to the antenna. Its impedance is what the coax sees."],
groundplane:["Ground plane / radials","Wires or a metal surface under a quarter-wave vertical that act as the antenna's other half. A car roof works as one."],
polarization:["Polarization","The orientation of the wave's electric field, set by the antenna. Vertical antennas send vertical waves. Mismatched polarization costs signal."],
repeater:["Repeater","A station on a hill or tower that receives on one frequency and retransmits on another at the same time. It stretches handheld range from a few km to tens of km."],
rptinput:["You transmit (repeater input)","The frequency the repeater listens on. Your radio jumps here only while you key the mic."],
rptoutput:["Repeater output","The frequency the repeater transmits on. Directories list this one. You listen here."],
offset:["Offset","The gap between a repeater's output and input. Standard is 600 kHz on 2 m and 5 MHz on 70 cm. Minus or plus tells your radio which way to shift."],
duplex:["Duplex","Whether your radio shifts frequency when it transmits. Minus or plus for a repeater. Simplex for radio to radio."],
simplex:["Simplex","Transmit and receive on the same frequency, radio to radio, no repeater."],
access:["Access tone","The tone or code a repeater needs before it will retransmit you."],
tonemode:["Tone mode","Tone sends a subaudible tone when you transmit. TSQL also keeps your speaker quiet unless the incoming signal carries that tone. DCS uses a digital code instead."],
ctcss:["CTCSS tone","A low tone, 67 to 254 Hz, mixed under your voice and filtered out so nobody hears it. Repeaters use it to ignore interference. Also called PL tone."],
tsql:["TSQL","Tone squelch. Sends the tone and also keeps your speaker quiet unless received signals carry the same tone."],
dcs:["DCS code","Digital-coded squelch. Same job as CTCSS, using a repeating digital code instead of a tone. Codes are three digits, like 023."],
channelname:["Channel name","The short tag shown on the radio's display."],
squelch:["Squelch","Mutes the speaker until a signal is strong enough or carries the right tone."],
chirp:["CHIRP","Free software that programs many ham radios from a computer, including the FT-60 with a programming cable. Channels live in a spreadsheet-style grid."],
codeplug:["Code plug","The full programming file for a commercial radio: channels, talkgroups, tones, keys, button settings. LMR techs build and load these."],
linkbudget:["Link budget","Start with transmit power, add gains, subtract losses. Compare what arrives with what the receiver needs."],
fspl:["Free-space path loss","Signal spreading out over distance in empty space. It grows 6 dB each time distance doubles, and more at higher frequency with the same antennas."],
rxlevel:["Received level","Signal strength at the receiver input, in dBm. More negative is weaker."],
sensitivity:["Sensitivity","The weakest signal a receiver can still use. More negative is better. A typical FM handheld is about −121 dBm (0.2 µV)."],
margin:["Fade margin","Received level minus sensitivity. Your safety buffer against fading and obstacles. Aim for 10 dB or more, more for rough terrain."],
horizon:["Radio horizon","How far two antennas can see each other before Earth's curve blocks the path. Raising either antenna pushes it out."],
fresnel:["Fresnel zone","A football-shaped space around the straight line between antennas. Keep 60% of it clear of trees and buildings or the signal weakens."],
clutter:["Terrain / clutter loss","Extra loss from hills, buildings, trees, and bodies. Free-space math leaves it out, so you add it yourself."],
receiver:["Receiver type","FM voice uses a sensitivity you enter. LoRa calculates sensitivity from spreading factor and bandwidth."],
lora:["LoRa","A long-range, low-speed radio method used by Meshtastic. It trades speed for the ability to decode signals below the noise floor."],
sf:["Spreading factor","How long LoRa stretches each symbol. Higher SF hears weaker signals but sends data slower and stays on the air longer."],
lorabw:["LoRa bandwidth","Width of the LoRa signal. Narrower is more sensitive but slower."],
lorarate:["LoRa data rate","Approximate bits per second for this SF and bandwidth. Meshtastic LongFast lands near 1 kbps."],
lmr:["LMR","Land mobile radio. Two-way radio systems for police, fire, utilities, bases, and businesses. Licensed under FCC Part 90."],
part90:["Part 90","The FCC rules for private land mobile radio. Radios must be certified for it and stations must be licensed."],
p25:["P25","Project 25. The digital LMR standard for US public safety and federal users. Supports AES encryption and interoperable trunking."],
dmr:["DMR","Digital Mobile Radio. A digital standard popular with businesses and hams. Two voice slots per 12.5 kHz channel."],
poc:["PoC","Push-to-talk over cellular. Radio-style talk groups carried over the cell network as data. Depends on towers being up."],
fdma:["FDMA","Frequency division. Each conversation gets its own channel."],
tdma:["TDMA","Time division. Two conversations share one channel by taking turns in fast time slots."],
trunked:["Trunked system","A controller hands out channels on demand to talk groups, like a phone switch. More users fit on fewer frequencies."],
talkaround:["Talkaround","Radio to radio directly, bypassing the repeater or trunked site. The LMR word for simplex."],
aes:["AES-256","The same encryption standard used in IT. In P25 it protects voice, but only when every radio has the right key loaded."],
kvl:["Key variable loader (KVL)","A handheld device that loads encryption keys into radios by cable. Key handling is where LMR and cybersecurity meet."],
otar:["OTAR","Over-the-air rekeying. Sending new encryption keys to radios by radio instead of by cable."],
grol:["GROL","General Radiotelephone Operator License. An FCC commercial license, Elements 1 and 3, that many LMR employers want."],
sdr:["SDR","Software-defined radio. A receiver that digitizes a slice of spectrum so software does the filtering and decoding. A $40 RTL-SDR covers roughly 24 to 1766 MHz."],
tetra:["TETRA","Europe's main digital public safety radio standard, similar in role to P25."],
narrowband:["Narrowbanding","The FCC requirement that Part 90 VHF/UHF systems move from 25 kHz to 12.5 kHz channels by 2013."],
modulation:["Modulation","Putting information onto a carrier by changing it. Change its strength for AM, its frequency for FM."],
modmode:["Modulation mode","AM varies the carrier's strength. FM varies its frequency. Ham and LMR voice on VHF/UHF is FM."],
carrier:["Carrier","The steady radio wave that modulation rides on."],
carrierlevel:["Carrier level","Carrier strength compared with no modulation. In FM it shrinks as power moves into sidebands. In AM it stays fixed."],
sideband:["Sidebands","New frequencies created on each side of the carrier by modulation. They carry the actual information."],
sidebandpower:["Sideband power","Share of total power sitting in the sidebands, where the information is."],
audiotone:["Audio tone (fm)","The pitch of the test tone doing the modulating. Voice is a mix of tones up to about 3 kHz."],
deviation:["Deviation (Δf)","How far FM swings the frequency away from center. Ham wide FM uses ±5 kHz. Narrowband uses ±2.5 kHz. Too much spills into the next channel."],
amdepth:["Modulation depth","How hard AM varies the carrier's strength. 100% swings it from zero to double. Over 100% distorts."],
modindex:["Modulation index","For FM, β = deviation ÷ audio frequency. Higher β means more sidebands and more bandwidth. For AM it is the depth, m."],
sigbw:["Occupied bandwidth","How much spectrum the signal takes. FM uses Carson's rule. AM takes twice the audio frequency."],
carson:["Carson's rule","A quick FM bandwidth estimate: 2 × (deviation + highest audio frequency). Covers about 98% of the power."],
bessel:["Bessel null","Modulation indexes where the FM carrier drops to zero. The first is β ≈ 2.405. Techs use it to set deviation precisely."],
spectrum:["Spectrum","Strength plotted against frequency. Each vertical line is one frequency component. This is what an SDR or spectrum analyzer shows."],
waterfall:["Waterfall","A spectrum display that scrolls over time, with color for strength. The standard view in SDR software."]
};
const TERMS=[
[/standing[- ]wave envelope/i,"envelope"],[/standing waves?/i,"standingwave"],[/characteristic impedance/i,"z0"],[/\bZ0\b/,"z0"],[/\bZL\b/,"impedance"],
[/reflected wave/i,"reflectedwave"],[/forward (wave|power)/i,"forward"],[/wavelength/i,"wavelength"],[/λ/,"wavelength"],[/target frequency/i,"target"],[/\bfrequency\b/i,"frequency"],
[/decibels?/i,"db"],[/\bdBm\b/,"dbm"],[/\bdBi\b/,"dbi"],[/\bdBd\b/,"dbd"],[/\bSWR\b/,"swr"],[/\|?Γ\|?/,"gamma"],[/return loss/i,"returnloss"],
[/reactance/i,"reactance"],[/\bimpedance\b/i,"impedance"],[/\bresonan(t|ce)\b/i,"resonance"],[/\bsweep\b/i,"sweep"],[/NanoVNA|Site Master/,"nanovna"],
[/\bEIRP\b/,"eirp"],[/\bERP\b/,"erp"],[/\brepeaters?\b/i,"repeater"],[/\boffset\b/i,"offset"],[/subaudible tone|access tone|\bCTCSS\b/i,"ctcss"],[/\bTSQL\b/,"tsql"],
[/\bsimplex\b/i,"simplex"],[/\btalkaround\b/i,"talkaround"],[/Part 90/,"part90"],[/link budget/i,"linkbudget"],[/free[- ]space( path)? loss|\bFSPL\b/i,"fspl"],
[/\bsensitivity\b/i,"sensitivity"],[/radio horizon/i,"horizon"],[/Fresnel/,"fresnel"],[/\bLoRa\b/,"lora"],[/spreading factor/i,"sf"],
[/Land mobile radio|\bLMR\b/i,"lmr"],[/\bP25\b/,"p25"],[/\bDMR\b/,"dmr"],[/Push-to-talk over cellular|\bPoC\b/i,"poc"],[/\bFDMA\b/,"fdma"],[/\bTDMA\b/,"tdma"],
[/\btrunked\b/i,"trunked"],[/\bAES(-256)?\b/,"aes"],[/\bOTAR\b/,"otar"],[/key variable loader|\bKVL\b/i,"kvl"],[/\bGROL\b/,"grol"],[/\bSDRs?\b/,"sdr"],
[/\bTETRA\b/,"tetra"],[/\bmodulation\b/i,"modulation"],[/\bcarrier\b/i,"carrier"],[/\bsidebands?\b/i,"sideband"],[/\bdeviation\b|Δf/i,"deviation"],
[/Carson/,"carson"],[/Bessel/,"bessel"],[/\bspectrum\b/i,"spectrum"],[/\bwaterfall\b/i,"waterfall"],[/\bphasors?\b/i,"phasor"],[/\bphase\b(?! [12])/i,"phase"],
[/\bperiod\b/i,"period"],[/\bV peak\b/,"vpeak"],[/picket fencing/i,"picket"],[/\bfeedlines?\b|\bcoax\b/i,"coax"],[/\bdipole\b/i,"dipole"],
[/ground plane|\bradials\b/i,"groundplane"],[/\bpolarization\b/i,"polarization"],[/narrowband(ing)?/i,"narrowband"],[/code plugs?/i,"codeplug"],[/\bCHIRP\b/,"chirp"],
[/Ohm's law/i,"ohm"],[/path difference/i,"pathdiff"],[/\bbeat(s|ing)?\b/i,"beat"],[/\breflection\b|\bmultipath\b/i,"multipath"],[/\bsquelch\b/i,"squelch"],
[/Space view/,"spaceview"],[/Scope view/,"scopeview"],[/2:1 line/,"bw21"],[/target frequency/i,"target"],[/\bfeedpoint\b/i,"feedpoint"],[/\bisotropic\b/i,"dbi"]
];

Object.assign(GL,{
element:["Exam element","FCC term for one written test. Technician is Element 2, General is 3, Extra is 4. The commercial GROL needs commercial Elements 1 and 3, which are different tests."],
ncvec:["NCVEC","National Conference of Volunteer Examiner Coordinators. Its Question Pool Committee writes the amateur pools and releases them into the public domain."],
pool:["Question pool","Every question an exam can draw from. The exam picks a fixed number from it, so working the pool is working the test."],
subelement:["Subelement","A topic section of a pool, such as G5 Electrical principles. Each supplies a set number of exam questions."],
group:["Question group","A small cluster of related questions, such as G5B. Amateur exams draw exactly one question from each group."],
keytopic:["Key topic","GROL's version of a group: six questions on one subject. The exam draws one from each key topic."],
aptitude:["Aptitude","Your recent accuracy on questions you have seen, weighted toward your latest answers. A miss pulls it down; getting it right brings it back."],
seen:["Seen","How many questions in this pool you have answered at least once."],
predicted:["Predicted score","An estimate of your score if you sat the exam now: your aptitude in each group, with unseen questions counted as a 25% guess."],
spaced:["Spaced repetition","Questions you answer right come back after longer gaps: 10 minutes, then 1, 3, 8, and 21 days. A miss resets the gap so it returns within a minute."],
due:["Due","Questions whose review gap has passed. Smart study shows these before brand-new questions."],
missedlist:["Missed list","Questions whose most recent answer was wrong. One leaves the list as soon as you answer it right."],
marked:["Marked","Questions you flagged with the Mark button or the M key. They wait in their own list."],
smartstudy:["Smart study","Picks your next question in this order: missed questions that are due, reviews that are due, new questions, then your weakest."],
practiceexam:["Practice exam","A full-length test drawn the way the real one is. Answers count toward your history when you submit."],
browse:["Browse pool","Every question with its answer, searchable. Good for review, but answering cold builds recall faster."],
drill:["Drill","Limit study to one subelement until you tap Drill again."],
generator:["Problem generator","Each problem uses fresh random values. The answer is computed in code, and the worked solution shows after you answer."],
colem:["COLEM","Commercial Operator License Examination Manager. The private organizations that give FCC commercial exams such as GROL."],
gist:["GitHub Gist","A small file stored in your GitHub account. A secret gist is unlisted, but anyone with its exact link can read it."],
token:["Access token","A password-like key that lets this page call GitHub as you. A token with only the gist scope cannot touch your repositories."],
mergesync:["Merge sync","Each device keeps a timestamped list of your answers. Syncing combines the lists, so answers from two devices add up instead of overwriting."],
grid:["Maidenhead grid square","A worldwide location code hams trade on the air, such as EL87. Two letters name a field, two digits a square (about 200 by 110 km here), and two more letters a subsquare (about 8 by 5 km)."],
homepoint:["Home point","Your station location for distance, bearing, and horizon math. It stays in this browser only."],
bearing:["Bearing","Compass direction from your home point to a site, in degrees clockwise from true north. Aim a beam antenna this way."],
dms:["Degrees, minutes, seconds","Another way to write coordinates. 27.5° is 27°30′00″."],
tiles:["Map tiles","The background map arrives as 256-pixel squares from OpenStreetMap. Squares you have viewed are saved here for offline use."],
arndex:["ARNDEx","A CSV layout RepeaterBook uses for exports. It includes latitude, longitude, and grid columns, so sites plot correctly."],
repeaterbook:["RepeaterBook","A community repeater directory. Its exports are for personal use only and may not be redistributed."],
haat:["HAAT","Height above average terrain: how high an antenna sits over the surrounding ground. It predicts coverage better than tower height alone."],
asr:["ASR","FCC Antenna Structure Registration, required for towers over 200 ft or near airports. The number links to the tower's location and lighting record."],
uls:["FCC ULS","Universal Licensing System: the FCC's public database of radio licenses, frequencies, and transmitter locations."],
gislayer:["GIS layer","One dataset in a mapping system, such as the county's telecommunication tower layer."],
aprs:["APRS","Automatic Packet Reporting System: short data bursts on 144.390 MHz in North America carrying position, weather, and messages."],
igate:["iGate","An APRS station that forwards packets it hears to the internet, where sites like aprs.fi show them."],
digipeater:["Digipeater","A digital repeater that retransmits APRS packets to extend their range."],
meshcore:["MeshCore","A LoRa mesh firmware similar to Meshtastic that relies on fixed repeater nodes instead of every node relaying."],
aredn:["AREDN","Amateur Radio Emergency Data Network: high-speed ham data meshes built on modified Wi-Fi gear."],
gmrs:["GMRS","General Mobile Radio Service: licensed UHF two-way radio near 462 and 467 MHz, with repeaters. One license covers a family, with no exam."],
osmand:["OsmAnd","An offline map app for phones that imports GPX files as favorites."],
gpx:["GPX","A common XML file format for waypoints and tracks, read by most GPS and map apps."],
kml:["KML","Google Earth's map file format."],
geojson:["GeoJSON","A JSON format for map features, used by uMap, QGIS, and many web maps."],
csvfile:["CSV","A plain spreadsheet file with comma-separated columns."],
node:["Node","One Meshtastic radio on the network."],
mesh:["Mesh","A network where radios relay each other's packets, so you can reach nodes you cannot hear directly."],
hoplimit:["Hop limit","How many times a packet may be relayed. Meshtastic's default is 3, which is enough for most meshes."],
packet:["Packet","One formatted unit of data moving through the network: text, position, telemetry, or an acknowledgement."],
preset:["Modem preset","A bundle of LoRa settings: bandwidth, spreading factor, and coding rate. Slower presets reach farther but use more airtime."],
longfast:["LongFast","Meshtastic's default modem preset. In the US its default slot is 906.875 MHz."],
airtime:["Airtime","How long a radio occupies the channel. Every node shares the same channel, so wasted airtime slows the whole mesh."],
meshchannel:["Meshtastic channel","A named, encrypted message group. Up to eight share one radio configuration; they do not get separate frequencies."],
psk:["PSK","Pre-shared key: the encryption key for a channel. Nodes need the same channel name and key to read each other."],
mqtt:["MQTT","A lightweight internet messaging protocol. Meshtastic uses it to bridge radio meshes through a broker."],
broker:["MQTT broker","The server that receives and forwards MQTT messages between gateways."],
uplink:["Uplink","Mesh to MQTT: your node forwards a channel's traffic to the broker."],
downlink:["Downlink","MQTT to mesh: traffic from the broker is delivered to your node's channel."],
ack:["ACK","Acknowledgement. Proof the network handled a packet, not proof that a person read it."],
tapback:["Tapback","An emoji reaction a person sends to a message. Unlike an ACK, it means someone actually saw it."],
rssi:["RSSI","Received signal strength, in dBm. More negative is weaker."],
snr:["SNR","Signal-to-noise ratio, in dB: how far a signal stands above the background noise. LoRa can decode signals below 0 dB SNR."],
noisefloor:["Noise floor","The background RF level a receiver hears with no signal present. Signals must rise above it, or for LoRa, come close to it."],
traceroute:["Traceroute","A test that lists the nodes a packet passed through to reach a destination, with SNR at each hop."],
nodedb:["NodeDB","Your node's list of nodes it has heard, capped at about 200 entries. Favorites are kept when it fills."],
roleclient:["CLIENT role","The default role: sends, receives, and relays when it helps the mesh."],
rolemute:["CLIENT_MUTE role","Sends and receives but never relays. For extra nodes sitting close to your main one."],
rolebase:["CLIENT_BASE role","A home base role that gives priority to relaying your own favorited nodes."],
rolerouter:["ROUTER and REPEATER roles","Infrastructure roles that relay aggressively. Only for planned high sites; misused, they congest the mesh."],
heap:["Heap","Free working memory on the node's processor. When it runs low, the firmware skips non-essential work."],
brownout:["Brownout","Supply voltage dipped too low and the processor reset. Check the battery, cable, and USB supply."],
heltec:["Heltec V3","A popular ESP32-S3 LoRa board with a small screen, common as a first Meshtastic node."],
esp32:["ESP32","A low-cost microcontroller with Wi-Fi and Bluetooth used in many Meshtastic boards."],
proxyclient:["Proxy to Client","Lets the radio reach MQTT through your phone's internet connection over Bluetooth."],
uv:["Microvolts (µV)","Receiver sensitivity is often quoted in microvolts across 50 Ω. 0.25 µV is about −119 dBm."],
nac:["NAC","Network Access Code: a 12-bit P25 code, like a digital tone, that tells radios which traffic to accept. The default is $293."],
r56:["Motorola R56","Motorola's standard for site grounding, bonding, and installation. Widely used as the LMR site benchmark."],
awg:["AWG","American Wire Gauge. Smaller numbers are thicker wire with less voltage drop."],
ber:["BER","Bit error rate: the fraction of digital bits received wrong. P25 audio holds up to about 5% BER, then breaks up."],
sinad:["SINAD","Signal plus noise and distortion over noise and distortion. 12 dB SINAD is the standard point for analog receiver sensitivity."],
talkgroup:["Talkgroup","A trunked radio group that the system routes like a channel, regardless of which frequency carries it."],
duplexer:["Duplexer","A set of tuned cavities that lets a repeater transmit and receive on one antenna without deafening itself."],
desense:["Desense","Loss of receiver sensitivity caused by a strong nearby signal, often your own transmitter through a weak duplexer."],
combiner:["Combiner","A device that feeds several transmitters into one antenna while keeping them from interfering."],
simulcast:["Simulcast","Several sites transmit the same signal on the same frequency at once, timed precisely so the overlap does not cancel."],
grounding:["Grounding and bonding","Grounding gives fault and lightning current a low-resistance path to earth. Bonding ties metal together so it stays at one potential."],
gmdss:["GMDSS","Global Maritime Distress and Safety System: the automated ship alerting system built on DSC, satellites, EPIRBs, and NAVTEX."],
dsc:["DSC","Digital selective calling: a digital burst that alerts or calls a specific station. VHF DSC uses channel 70."],
epirb:["EPIRB","Emergency position-indicating radio beacon. A 406 MHz EPIRB floats free and alerts rescuers through COSPAS-SARSAT satellites."],
sart:["SART","Search and rescue radar transponder. It answers a 9 GHz radar with a line of 12 dots pointing to the survivors."],
navtex:["NAVTEX","Automated marine safety broadcasts on 518 kHz, printed by a dedicated receiver."],
vts:["VTS","Vessel Traffic Service: Coast Guard traffic control for busy waterways."],
mayday:["Distress, urgency, safety","MAYDAY is distress (grave and imminent danger). PAN-PAN is urgency. SECURITE is safety, such as navigation warnings."],
inmarsat:["Inmarsat","A satellite network used for ship communication and GMDSS alerting."],
part80:["Part 80","The FCC rules for maritime radio stations."],
part97:["Part 97","The FCC rules for amateur radio."],
});
TERMS.push(
[/\bElements? [1-4]\b/,"element"],[/\bNCVEC\b/,"ncvec"],[/question pools?/i,"pool"],[/\bsubelements?\b/i,"subelement"],[/\bkey topics?\b/i,"keytopic"],
[/\baptitude\b/i,"aptitude"],[/predicted score/i,"predicted"],[/spaced repetition/i,"spaced"],[/\bpractice exams?\b/i,"practiceexam"],
[/\bCOLEMs?\b|Commercial Operator License Examination Manager/i,"colem"],[/\bgists?\b/i,"gist"],[/\btokens?\b/i,"token"],
[/\bgrid squares?\b|\bMaidenhead\b|\bsubsquares?\b/i,"grid"],[/\bhome point\b/i,"homepoint"],[/\bbearing\b/i,"bearing"],[/\bmap tiles\b|\btiles\b/i,"tiles"],
[/\bARNDEx\b/,"arndex"],[/\bRepeaterBook\b/,"repeaterbook"],[/\bHAAT\b/,"haat"],[/\bASR\b/,"asr"],[/\bULS\b/,"uls"],[/\bGIS\b/,"gislayer"],
[/\bAPRS\b/,"aprs"],[/\biGates?\b/i,"igate"],[/\bdigipeaters?\b|\bdigis\b/i,"digipeater"],[/\bMeshCore\b/,"meshcore"],[/\bAREDN\b/,"aredn"],[/\bGMRS\b/,"gmrs"],
[/\bOsmAnd\b/,"osmand"],[/\bGPX\b/,"gpx"],[/\bKML\b/,"kml"],[/\bGeoJSON\b/,"geojson"],[/\bCSV\b/,"csvfile"],
[/\bnodes?\b/i,"node"],[/\bmesh\b/i,"mesh"],[/\bhop limit\b/i,"hoplimit"],[/\bpackets?\b/i,"packet"],[/\b(modem )?presets?\b/i,"preset"],[/\bLongFast\b/,"longfast"],
[/\bairtime\b/i,"airtime"],[/\bPSK\b/,"psk"],[/\bMQTT\b/,"mqtt"],[/\bbroker\b/i,"broker"],[/\buplink\b/i,"uplink"],[/\bdownlink\b/i,"downlink"],
[/\bACKs?\b/,"ack"],[/\btapbacks?\b/i,"tapback"],[/\bRSSI\b/,"rssi"],[/\bSNR\b/,"snr"],[/\bnoise floor\b/i,"noisefloor"],[/\btraceroute\b/i,"traceroute"],
[/\bNodeDB\b/,"nodedb"],[/\bCLIENT_MUTE\b/,"rolemute"],[/\bCLIENT_BASE\b/,"rolebase"],[/\bCLIENT\b(?!_)/,"roleclient"],[/\bROUTER\b/,"rolerouter"],
[/\bheap\b/i,"heap"],[/\bBrownout\b/i,"brownout"],[/\bHeltec V3\b/,"heltec"],[/\bESP32(-S3)?\b/,"esp32"],[/Proxy to Client/,"proxyclient"],
[/µV/,"uv"],[/\bNAC\b/,"nac"],[/\bR56\b/,"r56"],[/\bAWG\b/,"awg"],[/\bBER\b/,"ber"],[/\bSINAD\b/,"sinad"],[/\bVSWR\b/,"swr"],
[/\bduplexers?\b/i,"duplexer"],[/\bdesense\b/i,"desense"],[/\bcombiners?\b/i,"combiner"],[/\bsimulcast\b/i,"simulcast"],[/\bgrounding\b|\bbonding\b/i,"grounding"],
[/\bGMDSS\b/,"gmdss"],[/\bDSC\b/,"dsc"],[/\bEPIRBs?\b/,"epirb"],[/\bSARTs?\b/,"sart"],[/\bNAVTEX\b/,"navtex"],[/\bVTS\b/,"vts"],[/\bMAYDAY\b|PAN-?PAN|SECURITE/,"mayday"],
[/\bInmarsat\b/i,"inmarsat"],[/Part 80\b/,"part80"],[/Part 97\b/,"part97"]
);


/* ---------- tagging and the hint popup ---------- */
const SKIP = '.eyebrow,.subtitle,button,output,select,input,textarea,a,code,kbd,script,style,canvas,svg,.term,[data-tip],[data-notips],.qtext,.answers,.toc,h1,h2,.leaflet-container,.hubbar,.hubfoot,#tip';
const AUTO = 'main p, main li, main td, main th, main label, main dd, main dt, main figcaption, main summary, main .key, main .toolhint';
function scopeOf(el) { return el.closest('section, article, .card') || document.body; }
const usedBy = new WeakMap();
function tagTerms(root) {
  if (!root || root.nodeType !== 1 || root.closest('[data-notips]')) return;
  const scope = scopeOf(root);
  let used = usedBy.get(scope); if (!used) { used = new Set(); usedBy.set(scope, used); }
  for (const [re, key] of TERMS) {
    if (used.has(key) || !GL[key]) continue;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => { const pe = n.parentElement; if (!pe || pe.closest(SKIP)) return NodeFilter.FILTER_REJECT; const lab = pe.closest('label'); return lab && lab.querySelector('input[type=checkbox],input[type=radio]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
    let n;
    while ((n = w.nextNode())) {
      const m = re.exec(n.data); if (!m || !m[0]) continue;
      const mid = n.splitText(m.index); mid.splitText(m[0].length);
      const sp = document.createElement('span'); sp.className = 'term'; sp.dataset.tip = key; sp.tabIndex = 0;
      mid.parentNode.replaceChild(sp, mid); sp.appendChild(mid); used.add(key); break;
    }
  }
}
function tagAll(root) { (root || document).querySelectorAll(AUTO).forEach(tagTerms); }
// explicit hints: data-tip="key" on any element; it gets the dotted underline and keyboard focus
function markExplicit(root) {
  (root || document).querySelectorAll('[data-tip]:not(.term)').forEach(el => { if (!GL[el.dataset.tip]) return; el.classList.add('term'); if (!el.matches('button,a,input,select,textarea,[tabindex]')) el.tabIndex = 0; });
}
let tip = null, tipEl = null, touch = false;
function ensureTip() { if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true; document.body.appendChild(tip); } return tip; }
function showTip(el) {
  const g = GL[el.dataset.tip]; if (!g) return;
  ensureTip();
  if (tipEl && tipEl !== el) tipEl.removeAttribute('aria-describedby');
  tipEl = el; tip.textContent = ''; const b = document.createElement('b'); b.textContent = g[0]; tip.appendChild(b); tip.appendChild(document.createTextNode(g[1])); tip.hidden = false;
  const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
  let x = Math.max(12, Math.min(r.left + r.width / 2 - tw / 2, vw - tw - 12));
  let y = r.bottom + 8; if (y + th > vh - 12) y = r.top - th - 8; if (y < 12) y = 12;
  tip.style.left = x + 'px'; tip.style.top = y + 'px'; el.setAttribute('aria-describedby', 'tip');
}
function hideTip() { if (tipEl) tipEl.removeAttribute('aria-describedby'); tipEl = null; if (tip) tip.hidden = true; }
const termOf = t => t && t.closest ? t.closest('.term[data-tip]') : null;
document.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; }, true);
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const t = termOf(e.target); if (t) showTip(t); });
document.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const t = termOf(e.target); if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) hideTip(); });
document.addEventListener('focusin', e => { if (touch) return; const t = termOf(e.target); if (t) showTip(t); });
document.addEventListener('focusout', e => { if (termOf(e.target)) hideTip(); });
document.addEventListener('click', e => {
  const t = termOf(e.target); const wasTouch = touch; touch = false;
  if (t && t.matches('span.term, .term:not(button):not(a):not(input)')) {
    if (t.closest('label')) e.preventDefault();
    if (wasTouch && t === tipEl) hideTip(); else showTip(t);
    return;
  }
  if (!t) hideTip();
}, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') hideTip();
  const t = termOf(e.target);
  if (t && t.tagName === 'SPAN' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t === tipEl && tip && !tip.hidden ? hideTip() : showTip(t); }
});
window.addEventListener('scroll', hideTip, { passive: true });
window.addEventListener('resize', hideTip);
function refresh(root) { markExplicit(root); tagAll(root); }
window.HubTips = { GL, TERMS, refresh, tag: tagTerms, add(map) { Object.assign(GL, map); } };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => refresh()); else refresh();
})();
