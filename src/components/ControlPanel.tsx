import React from 'react';
import {
  Activity,
  Zap,
  RotateCcw,
  Camera,
  Play,
  Pause,
  Sliders,
  Compass,
  Eye,
  Wind,
  Gauge,
  HelpCircle,
} from 'lucide-react';
import { Language } from '../types';
import { translations } from '../i18n/translations';

interface Props {
  currentLang: Language;
  experimentId: string;
  physicsParams: any;
  setPhysicsParams: (params: any) => void;
  onCaptureSnapshot: () => void;
  onRecordDataPoint: () => void;
  onReset: () => void;
}

export const ControlPanel: React.FC<Props> = ({
  currentLang,
  experimentId,
  physicsParams,
  setPhysicsParams,
  onCaptureSnapshot,
  onRecordDataPoint,
  onReset,
}) => {
  const t = translations[currentLang] || translations.en;

  // Safe parameters accessor
  const p = physicsParams || {};

  const updateParam = (key: string, value: any) => {
    setPhysicsParams({
      ...p,
      [key]: value,
    });
  };

  // Experiment-specific helper formulas
  const getExperimentTitle = () => {
    const cleanId = experimentId.replace('physics-', '').replace('chem-', '');
    return t[`${cleanId}Title`] || t[`${experimentId}Title`] || 'Simulation';
  };

  const getExperimentDesc = () => {
    const cleanId = experimentId.replace('physics-', '').replace('chem-', '');
    return t[`${cleanId}Desc`] || t[`${experimentId}Desc`] || '';
  };

  if (experimentId === 'standby' || !experimentId) {
    return (
      <div className="bg-slate-900/80 border border-white/5 backdrop-blur-xl p-6 rounded-2xl shadow-xl flex flex-col justify-center items-center text-center h-full min-h-[400px]">
        <Sliders className="w-12 h-12 text-slate-500 mb-4 animate-pulse" />
        <h3 className="text-base font-bold text-slate-300 font-sans">{t.variables}</h3>
        <p className="text-xs text-slate-400 mt-2 max-w-[240px]">
          {currentLang === 'am' ? 'እባክዎ መለኪያዎችን ለመቆጣጠር ከጎን ካርታው ላይ ሙከራ ይምረጡ።' : currentLang === 'om' ? 'Qorannoo dabalataa to\'achuuf yaalii tokko filadhaa.' : 'Please select an experiment from the sidebar to view and modify parameters.'}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900/80 border border-white/5 backdrop-blur-xl p-5 rounded-2xl shadow-xl space-y-5 h-full flex flex-col justify-between">
      <div className="space-y-4">
        {/* Header Block */}
        <div>
          <span className="text-[10px] font-bold text-cyan-500 uppercase tracking-widest">{t.variables}</span>
          <h2 className="text-base font-bold text-white mt-1 font-sans">{getExperimentTitle()}</h2>
          <p className="text-xs text-slate-400 mt-1">{getExperimentDesc()}</p>
        </div>

        {/* Dynamic Controls List per Experiment */}

        {/* 1. Simple Pendulum */}
        {experimentId === 'physics-pendulum' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>{t.length || 'Length (L)'}</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.pendulumLength ?? 2.5).toFixed(1)} m</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="5.0"
                step="0.1"
                value={p.pendulumLength ?? 2.5}
                onChange={(e) => updateParam('pendulumLength', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>{t.gravity || 'Gravity (g)'}</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.pendulumGravity ?? 9.81).toFixed(2)} m/s²</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { name: 'Earth', g: 9.81 },
                  { name: 'Moon', g: 1.62 },
                  { name: 'Mars', g: 3.72 },
                  { name: 'Jupiter', g: 24.79 },
                ].map((planet) => (
                  <button
                    key={planet.name}
                    type="button"
                    onClick={() => updateParam('pendulumGravity', planet.g)}
                    className={`py-1 rounded text-[9px] font-bold transition-all ${
                      (p.pendulumGravity ?? 9.81) === planet.g
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'bg-white/5 text-slate-400 hover:bg-white/10 border border-transparent'
                    }`}
                  >
                    {planet.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>{t.angle || 'Initial Angle (θ)'}</span>
                <span className="font-mono text-cyan-400 font-bold">{p.pendulumAngle ?? 30}°</span>
              </div>
              <input
                type="range"
                min="5"
                max="75"
                step="5"
                value={p.pendulumAngle ?? 30}
                onChange={(e) => updateParam('pendulumAngle', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">{t.period || 'Calculated Period (T)'}</span>
              <p className="text-lg font-bold font-mono text-cyan-400">
                {(2 * Math.PI * Math.sqrt((p.pendulumLength ?? 2.5) / (p.pendulumGravity ?? 9.81))).toFixed(2)} s
              </p>
            </div>
          </div>
        )}

        {/* 2. Ohm's Law */}
        {experimentId === 'physics-circuit' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>{t.voltage || 'Voltage (V)'}</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.circuitVoltage ?? 12.0).toFixed(1)} V</span>
              </div>
              <input
                type="range"
                min="1.5"
                max="24.0"
                step="0.5"
                value={p.circuitVoltage ?? 12.0}
                onChange={(e) => updateParam('circuitVoltage', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>{t.resistance || 'Resistance (R)'}</span>
                <span className="font-mono text-cyan-400 font-bold">{p.circuitResistance ?? 10} Ω</span>
              </div>
              <input
                type="range"
                min="1"
                max="100"
                step="1"
                value={p.circuitResistance ?? 10}
                onChange={(e) => updateParam('circuitResistance', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between bg-white/5 p-2.5 rounded-xl border border-white/5">
              <span className="text-xs text-slate-300">{t.switchState || 'Switch State'}</span>
              <button
                type="button"
                onClick={() => updateParam('circuitSwitchClosed', !(p.circuitSwitchClosed ?? true))}
                className={`px-3 py-1 rounded text-xs font-bold border transition-all ${
                  (p.circuitSwitchClosed ?? true)
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : 'bg-red-500/20 text-red-400 border-red-500/30'
                }`}
              >
                {(p.circuitSwitchClosed ?? true) ? t.closed || 'CLOSED' : t.open || 'OPEN'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
                <span className="text-[9px] text-slate-400 uppercase tracking-wider">{t.current || 'Current (I)'}</span>
                <p className="text-sm font-mono font-bold text-cyan-400">
                  {(p.circuitSwitchClosed ?? true)
                    ? ((p.circuitVoltage ?? 12.0) / (p.circuitResistance ?? 10)).toFixed(2)
                    : '0.00'}{' '}
                  A
                </p>
              </div>
              <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
                <span className="text-[9px] text-slate-400 uppercase tracking-wider">{t.power || 'Power (P)'}</span>
                <p className="text-sm font-mono font-bold text-amber-400">
                  {(p.circuitSwitchClosed ?? true)
                    ? (Math.pow(p.circuitVoltage ?? 12.0, 2) / (p.circuitResistance ?? 10)).toFixed(1)
                    : '0.0'}{' '}
                  W
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 3. Archimedes' Buoyancy */}
        {experimentId === 'physics-buoyancy' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Fluid Density (ρ)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.buoyancyDensity ?? 1000} kg/m³</span>
              </div>
              <input
                type="range"
                min="600"
                max="1400"
                step="50"
                value={p.buoyancyDensity ?? 1000}
                onChange={(e) => updateParam('buoyancyDensity', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Object Density (ρ_obj)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.buoyancyObjectDensity ?? 500} kg/m³</span>
              </div>
              <input
                type="range"
                min="200"
                max="1200"
                step="50"
                value={p.buoyancyObjectDensity ?? 500}
                onChange={(e) => updateParam('buoyancyObjectDensity', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Submerged State</span>
              <p className="text-xs font-bold text-cyan-400">
                {(p.buoyancyObjectDensity ?? 500) < (p.buoyancyDensity ?? 1000)
                  ? `Floating (${(((p.buoyancyObjectDensity ?? 500) / (p.buoyancyDensity ?? 1000)) * 100).toFixed(0)}% submerged)`
                  : 'Sinking (100% submerged)'}
              </p>
            </div>
          </div>
        )}

        {/* 4. Prism Dispersion */}
        {experimentId === 'physics-prism' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Incident Angle (θ)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.prismAngle ?? 45}°</span>
              </div>
              <input
                type="range"
                min="20"
                max="75"
                step="1"
                value={p.prismAngle ?? 45}
                onChange={(e) => updateParam('prismAngle', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Dispersion Effect</span>
              <p className="text-xs text-emerald-400 font-bold">Refractive Index (Glass): 1.52</p>
              <p className="text-[10px] text-slate-400">Short wavelengths (Violet) refract more than long ones (Red), creating the classic 3D rainbow spectrum dispersion.</p>
            </div>
          </div>
        )}

        {/* 5. Gravitational Free Fall */}
        {experimentId === 'physics-freefall' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Release Height (h)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.freefallHeight ?? 50} m</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={p.freefallHeight ?? 50}
                onChange={(e) => updateParam('freefallHeight', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between bg-white/5 p-2.5 rounded-xl border border-white/5">
              <span className="text-xs text-slate-300">Air Resistance</span>
              <button
                type="button"
                onClick={() => updateParam('freefallAirResistance', !(p.freefallAirResistance ?? true))}
                className={`px-3 py-1 rounded text-xs font-bold border transition-all ${
                  (p.freefallAirResistance ?? true)
                    ? 'bg-teal-500/20 text-teal-400 border-teal-500/30'
                    : 'bg-white/5 text-slate-400 border-white/10'
                }`}
              >
                {(p.freefallAirResistance ?? true) ? 'ENABLED' : 'DISABLED'}
              </button>
            </div>
          </div>
        )}

        {/* 6. Newton's 2nd Law - Cart & Pulley */}
        {experimentId === 'physics-pulley' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Cart Mass (M1)</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.pulleyCartMass ?? 5.0).toFixed(1)} kg</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="10.0"
                step="0.5"
                value={p.pulleyCartMass ?? 5.0}
                onChange={(e) => updateParam('pulleyCartMass', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Hanging Mass (M2)</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.pulleyHangingMass ?? 2.0).toFixed(1)} kg</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="5.0"
                step="0.5"
                value={p.pulleyHangingMass ?? 2.0}
                onChange={(e) => updateParam('pulleyHangingMass', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Friction Coeff (μ)</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.pulleyFriction ?? 0.1).toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="0.5"
                step="0.05"
                value={p.pulleyFriction ?? 0.1}
                onChange={(e) => updateParam('pulleyFriction', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 7. Hooke's Law Mass-Spring */}
        {experimentId === 'physics-hookes' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Spring Constant (k)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.hookesK ?? 50} N/m</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={p.hookesK ?? 50}
                onChange={(e) => updateParam('hookesK', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Load Mass (m)</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.hookesMass ?? 2.0).toFixed(1)} kg</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="5.0"
                step="0.1"
                value={p.hookesMass ?? 2.0}
                onChange={(e) => updateParam('hookesMass', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 8. Parallel Plate Capacitor */}
        {experimentId === 'physics-capacitor' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Plates separation (d)</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.capacitorDistance ?? 0.02 * 100).toFixed(1)} cm</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.05"
                step="0.005"
                value={p.capacitorDistance ?? 0.02}
                onChange={(e) => updateParam('capacitorDistance', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Voltage (V)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.capacitorVoltage ?? 100} V</span>
              </div>
              <input
                type="range"
                min="0"
                max="500"
                step="50"
                value={p.capacitorVoltage ?? 100}
                onChange={(e) => updateParam('capacitorVoltage', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 9. Magnetic Field */}
        {experimentId === 'physics-magnet' && (
          <div className="space-y-3">
            <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 text-center">
              <Compass className="w-8 h-8 text-cyan-400 mx-auto mb-1" />
              <p className="text-xs font-bold text-white">Interactive 3D Compass Grid</p>
              <p className="text-[10px] text-slate-400 mt-1">Move your 3D Orbit camera around the bar magnet. Every single miniature needle updates dynamically to point along the magnetic field flux lines!</p>
            </div>
          </div>
        )}

        {/* 10. Lens Geometric Optics */}
        {experimentId === 'physics-lens' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Focal Length (f)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.lensFocalLength ?? 15} cm</span>
              </div>
              <input
                type="range"
                min="5"
                max="30"
                step="1"
                value={p.lensFocalLength ?? 15}
                onChange={(e) => updateParam('lensFocalLength', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Object Distance (d_o)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.lensObjectDistance ?? 30} cm</span>
              </div>
              <input
                type="range"
                min="10"
                max="60"
                step="2"
                value={p.lensObjectDistance ?? 30}
                onChange={(e) => updateParam('lensObjectDistance', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 11. Wave Interference */}
        {experimentId === 'physics-slit' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Slit Separation (d)</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.slitDistance ?? 0.05).toFixed(3)} mm</span>
              </div>
              <input
                type="range"
                min="0.02"
                max="0.10"
                step="0.01"
                value={p.slitDistance ?? 0.05}
                onChange={(e) => updateParam('slitDistance', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Wavelength (λ)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.slitWavelength ?? 650} nm</span>
              </div>
              <input
                type="range"
                min="400"
                max="750"
                step="10"
                value={p.slitWavelength ?? 650}
                onChange={(e) => updateParam('slitWavelength', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 12. Projectile Motion */}
        {experimentId === 'physics-projectile' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Launch Angle</span>
                <span className="font-mono text-cyan-400 font-bold">{p.projectileAngle ?? 45}°</span>
              </div>
              <input
                type="range"
                min="15"
                max="85"
                step="5"
                value={p.projectileAngle ?? 45}
                onChange={(e) => updateParam('projectileAngle', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Velocity (v₀)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.projectileVelocity ?? 20} m/s</span>
              </div>
              <input
                type="range"
                min="10"
                max="40"
                step="2"
                value={p.projectileVelocity ?? 20}
                onChange={(e) => updateParam('projectileVelocity', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 13. Ideal Gas */}
        {experimentId === 'physics-gas' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Temperature (T)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.gasTemperature ?? 300} K</span>
              </div>
              <input
                type="range"
                min="100"
                max="600"
                step="20"
                value={p.gasTemperature ?? 300}
                onChange={(e) => updateParam('gasTemperature', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Volume (V)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.gasVolume ?? 10} L</span>
              </div>
              <input
                type="range"
                min="4"
                max="15"
                step="1"
                value={p.gasVolume ?? 10}
                onChange={(e) => updateParam('gasVolume', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 14. Inclined Plane */}
        {experimentId === 'physics-inclined' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Incline Angle (θ)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.inclineAngle ?? 30}°</span>
              </div>
              <input
                type="range"
                min="10"
                max="60"
                step="2"
                value={p.inclineAngle ?? 30}
                onChange={(e) => updateParam('inclineAngle', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 15. Pascal's Law */}
        {experimentId === 'physics-hydraulic' && (
          <div className="space-y-3">
            <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 text-center">
              <Gauge className="w-8 h-8 text-cyan-400 mx-auto mb-1 animate-pulse" />
              <p className="text-xs font-bold text-white">Mechanical Advantage</p>
              <p className="text-[10px] text-slate-400 mt-1">Applying F1 force on the narrow left piston translates to F2 = F1 * (A2 / A1) force on the wider piston, demonstrating the fluid power amplification in 3D!</p>
            </div>
          </div>
        )}

        {/* 16. Doppler Effect */}
        {experimentId === 'physics-doppler' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Source Speed (v_s)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.dopplerSourceSpeed ?? 30} m/s</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="10"
                value={p.dopplerSourceSpeed ?? 30}
                onChange={(e) => updateParam('dopplerSourceSpeed', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 17. Bernoulli Pipe */}
        {experimentId === 'physics-bernoulli' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Inlet Speed (v1)</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.bernoulliVelocity1 ?? 2.0).toFixed(1)} m/s</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="4.0"
                step="0.5"
                value={p.bernoulliVelocity1 ?? 2.0}
                onChange={(e) => updateParam('bernoulliVelocity1', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 18. Photoelectric Effect */}
        {experimentId === 'physics-photoelectric' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Intensity</span>
                <span className="font-mono text-cyan-400 font-bold">{p.photoelectricIntensity ?? 50}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="10"
                value={p.photoelectricIntensity ?? 50}
                onChange={(e) => updateParam('photoelectricIntensity', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 19. Centripetal Force */}
        {experimentId === 'physics-centripetal' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Angular Speed (ω)</span>
                <span className="font-mono text-cyan-400 font-bold">{p.centripetalOmega ?? 5} rad/s</span>
              </div>
              <input
                type="range"
                min="1"
                max="12"
                step="1"
                value={p.centripetalOmega ?? 5}
                onChange={(e) => updateParam('centripetalOmega', parseInt(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Radius (r)</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.centripetalRadius ?? 1.5).toFixed(1)} m</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.5"
                step="0.1"
                value={p.centripetalRadius ?? 1.5}
                onChange={(e) => updateParam('centripetalRadius', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 20. Faraday's Induction */}
        {experimentId === 'physics-induction' && (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                <span>Magnet Speed</span>
                <span className="font-mono text-cyan-400 font-bold">{(p.inductionVelocity ?? 1.0).toFixed(1)} m/s</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="2.5"
                step="0.1"
                value={p.inductionVelocity ?? 1.0}
                onChange={(e) => updateParam('inductionVelocity', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* Chemistry Experiments Controls */}
        {experimentId.startsWith('chem-') && (
          <div className="space-y-3">
            {experimentId === 'chem-periodic' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>Atomic Number (Z)</span>
                    <span className="font-mono text-emerald-400 font-bold">{p.atomicNumber ?? 6}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    step="1"
                    value={p.atomicNumber ?? 6}
                    onChange={(e) => updateParam('atomicNumber', parseInt(e.target.value))}
                    className="w-full accent-emerald-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
                <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider">Electron Shell Configuration</span>
                  <p className="text-sm font-bold font-mono text-emerald-400">
                    {p.atomicNumber <= 2 ? `${p.atomicNumber ?? 6}` : p.atomicNumber <= 10 ? `2, ${p.atomicNumber - 2}` : `2, 8, ${p.atomicNumber - 10}`}
                  </p>
                </div>
              </>
            )}

            {experimentId === 'chem-titration' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>{t.baseAdded || 'Volume NaOH Added'}</span>
                    <span className="font-mono text-emerald-400 font-bold">{(p.baseAdded ?? 12.5).toFixed(1)} mL</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    step="0.5"
                    value={p.baseAdded ?? 12.5}
                    onChange={(e) => updateParam('baseAdded', parseFloat(e.target.value))}
                    className="w-full accent-emerald-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
                <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider">{t.phLevel || 'Measured pH Level'}</span>
                  <p className="text-lg font-bold font-mono text-emerald-400">
                    {(7.0 + ((p.baseAdded ?? 12.5) / 50) * 7.0).toFixed(2)}
                  </p>
                </div>
              </>
            )}

            {experimentId === 'chem-bonding' && (
              <>
                <div>
                  <span className="text-xs text-slate-300 font-medium block mb-1">Bond Type & Structure</span>
                  <select
                    value={p.bondType || 'ionic'}
                    onChange={(e) => updateParam('bondType', e.target.value)}
                    className="w-full bg-slate-800 text-xs text-emerald-400 p-2 rounded-lg border border-white/10"
                  >
                    <option value="ionic">Ionic (NaCl Lattice)</option>
                    <option value="covalent-h2o">Covalent (H₂O)</option>
                    <option value="covalent-ch4">Covalent (CH₄)</option>
                    <option value="covalent-co2">Covalent (CO₂)</option>
                  </select>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>Interatomic Distance</span>
                    <span className="font-mono text-emerald-400 font-bold">{(p.bondDistance ?? 1.5).toFixed(2)} Å</span>
                  </div>
                  <input
                    type="range"
                    min="0.8"
                    max="3.0"
                    step="0.05"
                    value={p.bondDistance ?? 1.5}
                    onChange={(e) => updateParam('bondDistance', parseFloat(e.target.value))}
                    className="w-full accent-emerald-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
              </>
            )}

            {experimentId === 'chem-thermal' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>{t.temperature || 'Temperature (°C)'}</span>
                    <span className="font-mono text-amber-400 font-bold">{(p.thermalTemp ?? 45).toFixed(1)} °C</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="1"
                    value={p.thermalTemp ?? 45}
                    onChange={(e) => updateParam('thermalTemp', parseFloat(e.target.value))}
                    className="w-full accent-amber-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
              </>
            )}

            {experimentId === 'chem-electrolysis' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>DC Voltage (V)</span>
                    <span className="font-mono text-emerald-400 font-bold">{(p.electrolysisVoltage ?? 6.0).toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="12"
                    step="0.5"
                    value={p.electrolysisVoltage ?? 6.0}
                    onChange={(e) => updateParam('electrolysisVoltage', parseFloat(e.target.value))}
                    className="w-full accent-emerald-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
                <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 flex justify-between text-xs">
                  <span className="text-slate-400">Gas Yield (H₂ : O₂)</span>
                  <span className="font-mono text-cyan-400 font-bold">2 : 1 Ratio</span>
                </div>
              </>
            )}

            {experimentId === 'chem-kinetics' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>Reactant Temp (°C)</span>
                    <span className="font-mono text-amber-400 font-bold">{p.kineticsTemp ?? 35} °C</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="90"
                    step="1"
                    value={p.kineticsTemp ?? 35}
                    onChange={(e) => updateParam('kineticsTemp', parseInt(e.target.value))}
                    className="w-full accent-amber-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => updateParam('catalyst', !p.catalyst)}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                    p.catalyst ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-white/5 text-slate-300 border-white/10'
                  }`}
                >
                  {p.catalyst ? '⚡ Catalyst Active (Lower Ea)' : '➕ Add Catalyst'}
                </button>
              </>
            )}

            {experimentId === 'chem-gaslaws' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>Chamber Pressure (atm)</span>
                    <span className="font-mono text-emerald-400 font-bold">{(p.gasPressure ?? 1.5).toFixed(2)} atm</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="5.0"
                    step="0.1"
                    value={p.gasPressure ?? 1.5}
                    onChange={(e) => updateParam('gasPressure', parseFloat(e.target.value))}
                    className="w-full accent-emerald-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
              </>
            )}

            {experimentId === 'chem-flametest' && (
              <>
                <div>
                  <span className="text-xs text-slate-300 font-medium block mb-1">Metal Salt Specimen</span>
                  <select
                    value={p.flameSalt || 'Cu'}
                    onChange={(e) => updateParam('flameSalt', e.target.value)}
                    className="w-full bg-slate-800 text-xs text-emerald-400 p-2 rounded-lg border border-white/10"
                  >
                    <option value="Li">Lithium Chloride (Crimson Red)</option>
                    <option value="Na">Sodium Chloride (Yellow / Orange)</option>
                    <option value="K">Potassium Chloride (Lilac / Violet)</option>
                    <option value="Cu">Copper(II) Sulfate (Vivid Green)</option>
                  </select>
                </div>
              </>
            )}

            {experimentId === 'chem-vsepr' && (
              <>
                <div>
                  <span className="text-xs text-slate-300 font-medium block mb-1">Select Molecule</span>
                  <select
                    value={p.vseprMolecule || 'CH4'}
                    onChange={(e) => updateParam('vseprMolecule', e.target.value)}
                    className="w-full bg-slate-800 text-xs text-emerald-400 p-2 rounded-lg border border-white/10"
                  >
                    <option value="CH4">Methane (CH₄ - Tetrahedral 109.5°)</option>
                    <option value="H2O">Water (H₂O - Bent 104.5°)</option>
                    <option value="NH3">Ammonia (NH₃ - Trigonal Pyramidal 107°)</option>
                    <option value="CO2">Carbon Dioxide (CO₂ - Linear 180°)</option>
                  </select>
                </div>
              </>
            )}

            {experimentId === 'chem-crystal' && (
              <>
                <div>
                  <span className="text-xs text-slate-300 font-medium block mb-1">Unit Cell Lattice</span>
                  <select
                    value={p.latticeType || 'FCC'}
                    onChange={(e) => updateParam('latticeType', e.target.value)}
                    className="w-full bg-slate-800 text-xs text-emerald-400 p-2 rounded-lg border border-white/10"
                  >
                    <option value="SC">Simple Cubic (SC - 52% efficiency)</option>
                    <option value="BCC">Body-Centered Cubic (BCC - 68%)</option>
                    <option value="FCC">Face-Centered Cubic (FCC - 74%)</option>
                  </select>
                </div>
              </>
            )}

            {experimentId === 'chem-radioactive' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>Elapsed Time (Half-lives)</span>
                    <span className="font-mono text-purple-400 font-bold">{(p.halfLives ?? 1.5).toFixed(1)} t½</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    step="0.1"
                    value={p.halfLives ?? 1.5}
                    onChange={(e) => updateParam('halfLives', parseFloat(e.target.value))}
                    className="w-full accent-purple-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
                <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 flex justify-between text-xs">
                  <span className="text-slate-400">Remaining Parent Atom %</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {(Math.pow(0.5, p.halfLives ?? 1.5) * 100).toFixed(1)}%
                  </span>
                </div>
              </>
            )}

            {!['chem-periodic', 'chem-titration', 'chem-bonding', 'chem-thermal', 'chem-electrolysis', 'chem-kinetics', 'chem-gaslaws', 'chem-flametest', 'chem-vsepr', 'chem-crystal', 'chem-radioactive'].includes(experimentId) && (
              <div className="bg-white/5 p-3.5 rounded-xl border border-white/5 text-center space-y-1">
                <p className="text-xs text-emerald-400 font-semibold">3D Chemistry Lab Active</p>
                <p className="text-[11px] text-slate-400">Interact with the 3D apparatus and inspect real-time chemical parameters.</p>
              </div>
            )}
          </div>
        )}

        {/* Biology Experiments Controls */}
        {experimentId.startsWith('bio-') && (
          <div className="space-y-3">
            {experimentId === 'bio-cell' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateParam('cellType', 'animal')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                      (p.cellType ?? 'animal') === 'animal'
                        ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                        : 'bg-white/5 text-slate-300 border-white/10'
                    }`}
                  >
                    🐾 Animal Cell
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('cellType', 'plant')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                      p.cellType === 'plant'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-white/5 text-slate-300 border-white/10'
                    }`}
                  >
                    🌿 Plant Cell
                  </button>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>Organelle Explode View</span>
                    <span className="font-mono text-purple-400 font-bold">{p.explodeView ?? 0}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={p.explodeView ?? 0}
                    onChange={(e) => updateParam('explodeView', parseInt(e.target.value))}
                    className="w-full accent-purple-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
              </>
            )}

            {experimentId === 'bio-dna' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>{t.unzipStrand || 'Unzip Helicase Progress'}</span>
                    <span className="font-mono text-purple-400 font-bold">{p.unzipProgress ?? 0}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={p.unzipProgress ?? 0}
                    onChange={(e) => updateParam('unzipProgress', parseInt(e.target.value))}
                    className="w-full accent-purple-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
              </>
            )}

            {experimentId === 'bio-heart' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>{t.bpm || 'Heart Rate (BPM)'}</span>
                    <span className="font-mono text-rose-400 font-bold">{p.bpm ?? 75} BPM</span>
                  </div>
                  <input
                    type="range"
                    min="40"
                    max="180"
                    step="1"
                    value={p.bpm ?? 75}
                    onChange={(e) => updateParam('bpm', parseInt(e.target.value))}
                    className="w-full accent-rose-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
                <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 flex justify-between text-xs">
                  <span className="text-slate-400">{t.cardiacOutput || 'Estimated Output'}</span>
                  <span className="font-mono text-rose-400 font-bold">
                    {(((p.bpm ?? 75) * 70) / 1000).toFixed(2)} L/min
                  </span>
                </div>
              </>
            )}

            {experimentId === 'bio-mitosis' && (
              <>
                <div>
                  <span className="text-xs text-slate-300 font-medium block mb-1">Mitosis Phase</span>
                  <select
                    value={p.mitosisStage || 'metaphase'}
                    onChange={(e) => updateParam('mitosisStage', e.target.value)}
                    className="w-full bg-slate-800 text-xs text-purple-400 p-2 rounded-lg border border-white/10"
                  >
                    <option value="prophase">Prophase (Chromosomes Condense)</option>
                    <option value="metaphase">Metaphase (Alignment along equator)</option>
                    <option value="anaphase">Anaphase (Spindle Fibers pull chromatids)</option>
                    <option value="telophase">Telophase & Cytokinesis (Cell split)</option>
                  </select>
                </div>
              </>
            )}

            {experimentId === 'bio-enzyme' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>Temperature (°C)</span>
                    <span className="font-mono text-purple-400 font-bold">{p.enzymeTemp ?? 37} °C</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="70"
                    step="1"
                    value={p.enzymeTemp ?? 37}
                    onChange={(e) => updateParam('enzymeTemp', parseInt(e.target.value))}
                    className="w-full accent-purple-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>pH Level</span>
                    <span className="font-mono text-purple-400 font-bold">{(p.enzymePH ?? 7.0).toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="14"
                    step="0.5"
                    value={p.enzymePH ?? 7.0}
                    onChange={(e) => updateParam('enzymePH', parseFloat(e.target.value))}
                    className="w-full accent-purple-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
              </>
            )}

            {experimentId === 'bio-neuron' && (
              <>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>Stimulus Strength</span>
                    <span className="font-mono text-cyan-400 font-bold">{p.stimulusmV ?? 50} mV</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={p.stimulusmV ?? 50}
                    onChange={(e) => updateParam('stimulusmV', parseInt(e.target.value))}
                    className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
                <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 flex justify-between text-xs">
                  <span className="text-slate-400">Action Potential Peak</span>
                  <span className="font-mono text-emerald-400 font-bold">+35 mV</span>
                </div>
              </>
            )}

            {experimentId === 'bio-microscope' && (
              <>
                <div>
                  <span className="text-xs text-slate-300 font-medium block mb-1">Objective Lens Magnification</span>
                  <select
                    value={p.magnification || '40x'}
                    onChange={(e) => updateParam('magnification', e.target.value)}
                    className="w-full bg-slate-800 text-xs text-purple-400 p-2 rounded-lg border border-white/10"
                  >
                    <option value="4x">4x Low Power</option>
                    <option value="10x">10x Medium Power</option>
                    <option value="40x">40x High Power</option>
                    <option value="100x">100x Oil Immersion</option>
                  </select>
                </div>
              </>
            )}

            {experimentId === 'bio-genetics' && (
              <>
                <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-2 text-xs">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Punnett Cross (Tt x Tt)</span>
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="bg-purple-500/20 p-2 rounded-lg text-purple-300 font-bold">75% Dominant</div>
                    <div className="bg-white/10 p-2 rounded-lg text-slate-300 font-bold">25% Recessive</div>
                  </div>
                </div>
              </>
            )}

            {experimentId === 'bio-osmosis' && (
              <>
                <div>
                  <span className="text-xs text-slate-300 font-medium block mb-1">Bath Tonicity Solution</span>
                  <select
                    value={p.tonicity || 'isotonic'}
                    onChange={(e) => updateParam('tonicity', e.target.value)}
                    className="w-full bg-slate-800 text-xs text-purple-400 p-2 rounded-lg border border-white/10"
                  >
                    <option value="isotonic">Isotonic Solution (0.9% Normal RBC)</option>
                    <option value="hypertonic">Hypertonic Solution (3.0% Crenation)</option>
                    <option value="hypotonic">Hypotonic Solution (0.1% Lysis / Swelling)</option>
                  </select>
                </div>
              </>
            )}

            {!['bio-cell', 'bio-dna', 'bio-heart', 'bio-mitosis', 'bio-enzyme', 'bio-neuron', 'bio-microscope', 'bio-genetics', 'bio-osmosis'].includes(experimentId) && (
              <div className="bg-white/5 p-3.5 rounded-xl border border-white/5 text-center space-y-1">
                <p className="text-xs text-purple-400 font-semibold">3D Biology Specimen Active</p>
                <p className="text-[11px] text-slate-400">Interact with the 3D anatomical structure and inspect biological mechanics.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action panel footer */}
      <div className="pt-4 border-t border-white/5 space-y-2">
        <button
          type="button"
          onClick={onRecordDataPoint}
          className="w-full bg-cyan-500/10 hover:bg-cyan-500/15 border border-cyan-500/20 text-cyan-400 text-xs font-bold py-2 px-4 rounded-xl flex items-center justify-center gap-2 transition-all"
        >
          <Activity className="w-4 h-4" />
          <span>{t.recordDataPoint || 'Record Data Point'}</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCaptureSnapshot}
            className="w-full bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{currentLang === 'am' ? 'ፎቶ አንሳ' : currentLang === 'om' ? 'Waraabi' : 'Snapshot'}</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="w-full bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.reset || 'Reset'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
