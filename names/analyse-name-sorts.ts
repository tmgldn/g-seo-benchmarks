import fs from "node:fs";

const dateStr = "2026-07-22";

const nameResults = fs
  .readFileSync(`../data/ranks-names-random-${dateStr}.txt`, "utf8")
  .trim()
  .split("\n")
  .map((y) => y.split(",").map((z) => ~~z));

const vpnNames: string[] = `BlueVPN
CyanVPN
GreenVPN
IndigoVPN
PinkVPN
PurpleVPN
RedVPN
YellowVPN
ApricotVPN
AvocadoVPN
BananaVPN
CherryVPN
CurrantVPN
GrapeVPN
GuavaVPN
LemonVPN
LimeVPN
MangoVPN
MelonVPN
NectarineVPN
OliveVPN
PapayaVPN
PeachVPN
PearVPN
PineappleVPN
PlumVPN
StrawberryVPN
WatermelonVPN
BatVPN
BearVPN
BeeVPN
BirdVPN
ButterflyVPN
CatVPN
CowVPN
CrocodileVPN
DeerVPN
DogVPN
DolphinVPN
EagleVPN
ElephantVPN
FishVPN
FlamingoVPN
FoxVPN
FrogVPN
GeckoVPN
GiraffeVPN
GorillaVPN
HamsterVPN
HippoVPN
HorseVPN
KangarooVPN
KoalaVPN
LionVPN
MonkeyVPN
OstrichVPN
PandaVPN
ParrotVPN
PeacockVPN
PenguinVPN
RabbitVPN
RhinoVPN
SharkVPN
SnakeVPN
SquirrelVPN
TigerVPN
TurtleVPN
WhaleVPN
WolfVPN
ZebraVPN
RedholdVPN
TreeflexVPN
TrippledexVPN
KanlamVPN
BigtaxVPN
DaltfreshVPN
OtcomVPN
TresomVPN
VoltsillamVPN
BiodexVPN
GreenlamVPN
VivaVPN
MatsoftVPN
ZoolabVPN
SubinVPN
ZamitVPN
SonsingVPN
KonklabVPN
AlphaVPN
LatluxVPN
VoyatouchVPN
AlphazapVPN
HoldlamisVPN
BamityVPN
LotstringVPN
HatityVPN
TempsoftVPN
OverholdVPN
FixflexVPN
KonkluxVPN
ZontraxVPN
TampflexVPN
SpanVPN
NamfixVPN
TranscofVPN
SonairVPN
StrongholdVPN
FintoneVPN
OpelaVPN
LotluxVPN
RonstringVPN
ZathinVPN
DuobamVPN
KeylexVPN`.split("\n");

function calcMeanPositions(results: number[][], firstN: number = results.length): number[] {
  const allOutIndicesPerIn = new Array(vpnNames.length).fill(0).map<number[]>(() => []);
  console.log(results.length);
  for (let i = 0; i < firstN; i++) {
    const result = results[i];
    for (let j = 0; j < result.length; j++) {
      allOutIndicesPerIn[result[j]].push(j);
    }
  }
  return allOutIndicesPerIn.map((v) => v.reduce((a, b) => a + b, 0) / v.length);
}

const expected = calcMeanPositions(nameResults);

console.log(
  expected
    .map((v, i) => [vpnNames[i], v] as const)
    .sort((a, b) => {
      return a[1] - b[1];
    })
    .map((x) => x[1].toFixed(2) + " " + x[0])
    .join("\n"),
);
