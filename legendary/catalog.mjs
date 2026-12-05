// Inventory, not bundled or validated emulators.
export const machines = [
["Osirus","Access Virus A/B/C",true],["OsTIrus","Access Virus TI/TI2/Snow",true],["JE8086","Roland JP-8000/8080",true],["NodalRed2x","Clavia Nord Lead 2X",true],["Xenia","Waldorf Microwave II/XT",true],["Vavra","Waldorf microQ",true],["Goldfinger","Waldorf Q",false],["BlueGiant","Novation Supernova II",false],["Jade","Roland JD-990",false],["88EmuPlayer","Roland Sound Canvas / MT-32",false],["Triplex","Roland SRV/SDE/SDX-330",false],["OL-3S","Boss SE-70",false],["DigiSpace","Roland RE-3",false],["CandyVerb","Roland DEP-5",false]
].map(([name,hardware,web])=>({name,hardware,web,requiresRom:true,localIntegrated:false}));
