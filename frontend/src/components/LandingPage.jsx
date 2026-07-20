import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useMutation, useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, Truck, Clock, ShieldCheck, Map, FileText, Brain,
  AlertCircle, Loader2, ChevronRight, ArrowRight, Zap,
  CheckCircle2, Navigation, User, Building2, Hash,
  ChevronDown, Package, Settings, MessageSquare, AlertTriangle, Route
} from 'lucide-react';
import axios from 'axios';
import LocationPicker from './LocationPicker';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const planRoute = (data) => axios.post(`${API_BASE}/api/plan-route/`, data).then(r => r.data);
const fetchVehicles = () => axios.get(`${API_BASE}/api/vehicles/`).then(r => r.data);
const fetchTrailers = () => axios.get(`${API_BASE}/api/trailers/`).then(r => r.data);
const fetchDrivers = () => axios.get(`${API_BASE}/api/drivers/`).then(r => r.data);

function AccordionSection({ title, icon: Icon, isOpen, onToggle, children, errorCount = 0 }) {
  return (
    <div className={`border border-[var(--color-border)] rounded-xl bg-[var(--color-surface)] mb-3 transition-colors duration-200 ${isOpen ? 'overflow-visible' : 'overflow-hidden'}`}>
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 bg-[var(--color-bg-subtle)] hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-muted)] shadow-sm">
            <Icon size={16} />
          </div>
          <span className="font-semibold text-[var(--color-text)]">{title}</span>
          {errorCount > 0 && (
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-danger-500 text-white text-[10px] font-bold">
              {errorCount}
            </span>
          )}
        </div>
        <ChevronDown size={18} className={`text-[var(--color-muted)] transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0, overflow: 'hidden' }}
            animate={{ height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } }}
            exit={{ height: 0, opacity: 0, overflow: 'hidden' }}
            transition={{ duration: 0.2 }}
          >
            <div className="p-4 border-t border-[var(--color-border)]">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function LandingPage({ onTripPlanned, isDarkMode, toggleDarkMode }) {
  const [openSection, setOpenSection] = useState('route');

  const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm({
    defaultValues: {
      current_location: 'Chicago, IL',
      pickup_location: 'Oklahoma City, OK',
      dropoff_location: 'Los Angeles, CA',
      current_cycle_used: 0,
      driver_id: '',
      carrier_name: 'Spotter Logistics',
      vehicle_id: '',
      trailer_id: '',
      priority: 'Standard',
      route_strategy: 'Balanced',
      cargo_name: 'General Freight',
      cargo_weight_lbs: 35000,
      cargo_pallets: 22,
      is_hazardous: false,
      is_fragile: false,
      temperature_required: false,
      dispatcher_notes: ''
    }
  });

  const { data: vehicles } = useQuery({ queryKey: ['vehicles'], queryFn: fetchVehicles });
  const { data: trailers } = useQuery({ queryKey: ['trailers'], queryFn: fetchTrailers });
  const { data: drivers } = useQuery({ queryKey: ['drivers'], queryFn: fetchDrivers });

  const { mutate, isPending, error } = useMutation({
    mutationFn: planRoute,
    onSuccess: (data) => onTripPlanned(data),
  });

  const onSubmit = (values) => {
    mutate({ ...values, current_cycle_used: parseFloat(values.current_cycle_used) || 0 });
  };

  const errorMessage = error?.response?.data?.detail || error?.message || null;

  // Auto-select first vehicle, trailer, and driver when loaded
  useEffect(() => {
    if (vehicles && vehicles.length > 0 && !watch('vehicle_id')) {
      setValue('vehicle_id', vehicles[0].id);
    }
    if (trailers && trailers.length > 0 && !watch('trailer_id')) {
      setValue('trailer_id', trailers[0].id);
    }
    if (drivers && drivers.length > 0 && !watch('driver_id')) {
      setValue('driver_id', drivers[0].id);
    }
  }, [vehicles, trailers, drivers, setValue, watch]);

  const selectedDriverId = watch('driver_id');
  const selectedDriver = drivers?.find(d => d.id == selectedDriverId);

  // Auto-select the driver's default assigned vehicle when they are chosen
  useEffect(() => {
    if (selectedDriver && selectedDriver.assigned_vehicle) {
      setValue('vehicle_id', selectedDriver.assigned_vehicle);
    }
  }, [selectedDriver?.id, selectedDriver?.assigned_vehicle, setValue]);

  const toggleSection = (section) => {
    setOpenSection(openSection === section ? null : section);
  };

  const selectedVehicleId = watch('vehicle_id');
  const selectedVehicle = vehicles?.find(v => v.id == selectedVehicleId);
  const selectedTrailerId = watch('trailer_id');
  const selectedTrailer = trailers?.find(t => t.id == selectedTrailerId);
  const strategy = watch('route_strategy');
  const cargoWeight = watch('cargo_weight_lbs');

  // Hard validation check
  const isOverweight = selectedTrailer && cargoWeight > selectedTrailer.max_payload_lbs;
  const isHazmatConflict = watch('is_hazardous') && selectedTrailer && selectedTrailer.trailer_type !== 'Tanker';
  
  let licenseDaysLeft = null;
  let isLicenseExpired = false;
  if (selectedDriver && selectedDriver.license_expiry) {
    const expiry = new Date(selectedDriver.license_expiry);
    const today = new Date();
    const diffTime = expiry - today;
    licenseDaysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    isLicenseExpired = licenseDaysLeft < 0;
  }

  const currentCycleUsed = parseFloat(watch('current_cycle_used')) || 0;
  const isHOSExhausted = currentCycleUsed >= 70;

  return (
    <div className="min-h-screen bg-transparent pb-24">
      {/* ─── Navigation ─── */}
      <nav className="fixed top-0 inset-x-0 z-50 glass">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl overflow-hidden shadow-lg shadow-brand-500/20 shrink-0">
              <img src="/favicon.png" alt="Spotter AI" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="font-bold text-[var(--color-text)] tracking-tight text-base">Spotter AI</span>
              <span className="text-[var(--color-muted)] text-[10px] block leading-none mt-0.5 font-medium uppercase tracking-widest">Fleet Platform</span>
            </div>
          </div>
          
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)] shadow-sm hover:shadow transition-all duration-200"
            aria-label="Toggle Theme"
          >
            {isDarkMode ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            )}
          </button>
        </div>
      </nav>

      <div className="pt-28 px-4 sm:px-6 max-w-4xl mx-auto">
        
        <div className="text-center mb-10">
          <h1 className="text-3xl font-extrabold text-[var(--color-text)] mb-3">Create Dispatch Plan</h1>
          <p className="text-[var(--color-text-secondary)] text-sm max-w-lg mx-auto">Enter route and vehicle specifics to generate an FMCSA-compliant trip schedule with AI fuel and ETA estimations.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-2">
          
          {/* 1. ROUTE DETAILS */}
          <AccordionSection 
            title="Route Details" 
            icon={Map} 
            isOpen={openSection === 'route'} 
            onToggle={() => toggleSection('route')}
            errorCount={(errors.current_location ? 1 : 0) + (errors.pickup_location ? 1 : 0) + (errors.dropoff_location ? 1 : 0)}
          >
            <div className="space-y-4">
              <div>
                <label className="label mb-1.5 block">Current Location</label>
                <Controller
                  name="current_location"
                  control={control}
                  rules={{ required: 'Current location is required' }}
                  render={({ field }) => <LocationPicker {...field} placeholder="Search city or zip..." color="text-brand-500" />}
                />
                {errors.current_location && <p className="text-danger-500 text-xs mt-1">{errors.current_location.message}</p>}
              </div>

              <div>
                <label className="label mb-1.5 block">Pickup Location</label>
                <Controller
                  name="pickup_location"
                  control={control}
                  rules={{ required: 'Pickup location is required' }}
                  render={({ field }) => <LocationPicker {...field} placeholder="Search pickup..." color="text-warning-500" />}
                />
                {errors.pickup_location && <p className="text-danger-500 text-xs mt-1">{errors.pickup_location.message}</p>}
              </div>

              <div>
                <label className="label mb-1.5 block">Dropoff Location</label>
                <Controller
                  name="dropoff_location"
                  control={control}
                  rules={{ required: 'Dropoff location is required' }}
                  render={({ field }) => <LocationPicker {...field} placeholder="Search destination..." color="text-success-500" />}
                />
                {errors.dropoff_location && <p className="text-danger-500 text-xs mt-1">{errors.dropoff_location.message}</p>}
              </div>
            </div>
          </AccordionSection>

          {/* 2. VEHICLE & DRIVER */}
          <AccordionSection 
            title="Vehicle & Driver" 
            icon={Truck} 
            isOpen={openSection === 'vehicle'} 
            onToggle={() => toggleSection('vehicle')}
          >
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label mb-1.5 block">Assign Driver</label>
                  <select {...register('driver_id')} className="input-field w-full">
                    {drivers?.map(d => (
                      <option key={d.id} value={d.id}>{d.name} ({d.employee_id})</option>
                    ))}
                  </select>
                  {selectedDriver && (
                    <div className="mt-3 p-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-[var(--color-border)]">
                        <span className="text-xs font-bold text-[var(--color-text)]">Live ELD Status</span>
                        {isLicenseExpired || isHOSExhausted ? (
                          <span className="text-xs font-bold text-danger-500 bg-danger-50 dark:bg-danger-500/10 px-2 py-0.5 rounded">ILLEGAL TO DISPATCH</span>
                        ) : (
                          <span className="text-xs font-bold text-success-500 bg-success-50 dark:bg-success-500/10 px-2 py-0.5 rounded">LEGAL TO DISPATCH</span>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-[var(--color-muted)] block mb-0.5">Remaining Drive</span>
                          <span className="font-semibold text-[var(--color-text)]">11h 00m</span>
                        </div>
                        <div>
                          <span className="text-[var(--color-muted)] block mb-0.5">Remaining Duty</span>
                          <span className="font-semibold text-[var(--color-text)]">14h 00m</span>
                        </div>
                        <div>
                          <span className="text-[var(--color-muted)] block mb-0.5">Remaining Cycle</span>
                          <span className={`font-semibold ${isHOSExhausted ? 'text-danger-500' : 'text-[var(--color-text)]'}`}>
                            {Math.max(0, 70 - currentCycleUsed).toFixed(1)}h
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--color-muted)] block mb-0.5">License Status</span>
                          {isLicenseExpired ? (
                            <span className="font-semibold text-danger-500">Expired</span>
                          ) : licenseDaysLeft !== null && licenseDaysLeft <= 30 ? (
                            <span className="font-semibold text-warning-500">Exp. in {licenseDaysLeft}d</span>
                          ) : (
                            <span className="font-semibold text-success-500">Valid</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className="label mb-1.5 block">Hours Used in Current Cycle (0-70)</label>
                  <input type="number" step="0.5" {...register('current_cycle_used')} className="input-field w-full" placeholder="0" />
                  {isHOSExhausted && (
                    <p className="text-danger-500 text-xs mt-1">🔴 HOS limit exhausted (max 70).</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label mb-1.5 block">Power Unit</label>
                  <select {...register('vehicle_id')} className="input-field w-full">
                    {vehicles?.map(v => (
                      <option key={v.id} value={v.id}>{v.truck_number} - {v.manufacturer} {v.name}</option>
                    ))}
                  </select>
                  {selectedVehicle && (
                    <div className="mt-2 text-xs text-[var(--color-muted)] flex flex-wrap gap-x-3 gap-y-1">
                      <span>MPG: {selectedVehicle.mpg}</span>
                      <span>Tank: {selectedVehicle.fuel_tank_gallons} gal</span>
                      <span>GVWR: {selectedVehicle.gvwr_lbs.toLocaleString()} lbs</span>
                    </div>
                  )}
                </div>
                
                <div>
                  <label className="label mb-1.5 block">Trailer</label>
                  <select {...register('trailer_id')} className="input-field w-full">
                    {trailers?.map(t => (
                      <option key={t.id} value={t.id}>{t.trailer_number} - {t.trailer_type} ({t.length_ft}ft)</option>
                    ))}
                  </select>
                  {selectedTrailer && (
                    <div className="mt-2 text-xs text-[var(--color-muted)] flex flex-wrap gap-x-3 gap-y-1">
                      <span>Max Payload: {selectedTrailer.max_payload_lbs.toLocaleString()} lbs</span>
                      <span>Empty Wt: {selectedTrailer.empty_weight_lbs.toLocaleString()} lbs</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </AccordionSection>

          {/* 3. CARGO */}
          <AccordionSection 
            title="Cargo Details" 
            icon={Package} 
            isOpen={openSection === 'cargo'} 
            onToggle={() => toggleSection('cargo')}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="label mb-1.5 block">Commodity / Cargo Name</label>
                  <input {...register('cargo_name')} className="input-field w-full" placeholder="General Freight" />
                </div>
                <div>
                  <label className="label mb-1.5 block">Pallets</label>
                  <input type="number" {...register('cargo_pallets')} className="input-field w-full" placeholder="22" />
                </div>
              </div>

              <div>
                <label className="label mb-1.5 block flex items-center justify-between">
                  <span>Cargo Weight (lbs)</span>
                  {selectedTrailer && (
                    <span className={`text-[10px] font-bold ${isOverweight ? 'text-danger-500' : 'text-success-500'}`}>
                      Max: {selectedTrailer.max_payload_lbs.toLocaleString()} lbs
                    </span>
                  )}
                </label>
                <input type="number" {...register('cargo_weight_lbs')} className={`input-field w-full ${isOverweight ? 'border-danger-500 focus:ring-danger-500/20 bg-danger-50 dark:bg-danger-500/10' : ''}`} placeholder="35000" />
                {isOverweight && (
                  <p className="text-danger-500 text-xs mt-1 flex items-center gap-1"><AlertTriangle size={12}/> Weight exceeds trailer payload capacity!</p>
                )}
              </div>

              <div className="flex flex-wrap gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" {...register('is_hazardous')} className="rounded text-brand-500 focus:ring-brand-500 w-4 h-4 bg-surface-100 border-surface-300" />
                  <span className="text-sm font-medium text-[var(--color-text)]">Hazardous Material (HAZMAT)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" {...register('is_fragile')} className="rounded text-brand-500 focus:ring-brand-500 w-4 h-4 bg-surface-100 border-surface-300" />
                  <span className="text-sm font-medium text-[var(--color-text)]">Fragile</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" {...register('temperature_required')} className="rounded text-brand-500 focus:ring-brand-500 w-4 h-4 bg-surface-100 border-surface-300" />
                  <span className="text-sm font-medium text-[var(--color-text)]">Temperature Control</span>
                </label>
              </div>

              {isHazmatConflict && (
                <div className="p-3 bg-danger-50 dark:bg-danger-500/10 border border-danger-200 dark:border-danger-500/20 rounded-lg text-danger-600 dark:text-danger-400 text-xs flex items-start gap-2">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                  <span>Hazardous materials can only be transported in authorized Tanker trailers. Please change the trailer selection.</span>
                </div>
              )}
            </div>
          </AccordionSection>

          {/* 4. ADVANCED ROUTING */}
          <AccordionSection 
            title="Advanced Routing" 
            icon={Route} 
            isOpen={openSection === 'advanced'} 
            onToggle={() => toggleSection('advanced')}
          >
            <div className="space-y-6">
              <div>
                <label className="label mb-2 block">Trip Priority</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {['Standard', 'High', 'Critical', 'Express'].map(p => (
                    <label key={p} className="relative">
                      <input type="radio" value={p} {...register('priority')} className="peer sr-only" />
                      <div className="px-3 py-2 text-center text-sm font-medium rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-muted)] peer-checked:border-brand-500 peer-checked:bg-brand-50 dark:peer-checked:bg-brand-500/10 peer-checked:text-brand-600 dark:peer-checked:text-brand-400 cursor-pointer transition-colors">
                        {p}
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="label mb-2 block">Route Strategy</label>
                
                <div className="space-y-2">
                  {[
                    { val: 'Fastest', eta: '-5%', fuel: '+8%', toll: 'High' },
                    { val: 'Balanced', eta: 'Optimal', fuel: 'Optimal', toll: 'Medium' },
                    { val: 'Fuel Efficient', eta: '+10%', fuel: '-12%', toll: 'Low' },
                    { val: 'Safest', eta: '+15%', fuel: '+5%', toll: 'Low' }
                  ].map(s => (
                    <label key={s.val} className={`relative flex items-center p-3 border rounded-xl cursor-pointer transition-colors ${strategy === s.val ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-bg-subtle)]'}`}>
                      <input type="radio" value={s.val} {...register('route_strategy')} className="peer sr-only" />
                      
                      <div className={`w-4 h-4 rounded-full border mr-3 flex items-center justify-center ${strategy === s.val ? 'border-brand-500' : 'border-surface-300 dark:border-surface-600'}`}>
                        {strategy === s.val && <div className="w-2 h-2 rounded-full bg-brand-500" />}
                      </div>

                      <div className="flex-1 font-semibold text-sm text-[var(--color-text)]">{s.val}</div>
                      
                      <div className="flex gap-4 text-xs font-medium">
                        <span className={`w-16 text-right ${s.eta.includes('-') ? 'text-success-500' : 'text-[var(--color-muted)]'}`}>ETA: {s.eta}</span>
                        <span className={`w-20 text-right ${s.fuel.includes('-') ? 'text-success-500' : 'text-[var(--color-muted)]'}`}>Fuel: {s.fuel}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </AccordionSection>

          {/* 5. NOTES */}
          <AccordionSection 
            title="Dispatcher Notes" 
            icon={MessageSquare} 
            isOpen={openSection === 'notes'} 
            onToggle={() => toggleSection('notes')}
          >
            <textarea 
              {...register('dispatcher_notes')} 
              className="input-field w-full min-h-[100px] resize-y" 
              placeholder="Add any specific instructions for the driver or facility..." 
            />
          </AccordionSection>

          {/* Error & Submit */}
          <AnimatePresence>
            {errorMessage && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="p-4 rounded-xl bg-danger-50 dark:bg-danger-500/10 border border-danger-100 dark:border-danger-500/20 mb-4 overflow-hidden">
                <p className="text-danger-600 dark:text-danger-400 text-sm font-medium">
                  {typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={isPending || isOverweight || isHazmatConflict || isLicenseExpired || isHOSExhausted}
            className="w-full btn-primary py-4 text-base rounded-xl mt-4 disabled:opacity-50 disabled:cursor-not-allowed shadow-brand-500/25"
          >
            {isPending ? (
              <><Loader2 size={18} className="animate-spin mr-2 inline" /> Generating Dispatch Plan...</>
            ) : (
              <><Map size={18} className="mr-2 inline" /> Plan Trip Route</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
