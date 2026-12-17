import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { mapsKey } from './maps-key';

export interface Pin {
  lat: number;
  lng: number;
  /** Short text on the pin. */
  mark: string;
  title: string;
  color: string;
}

/**
 * The same values as the app's `AppColors`. Google's pin takes a colour value,
 * not a CSS variable.
 */
export const pinColors = {
  stop: '#5b2a86',
  home: '#9a3f00',
  start: '#0a2a6b',
  moving: '#0f6b32',
};

/** Sri Lanka, until there is a pin to show. */
const fallbackCentre = { lat: 7.87, lng: 80.77 };
const fitZoom = 15;
/** Google's ID for trying advanced markers. Replace with our own before release. */
const mapId = 'DEMO_MAP_ID';

interface MapParts {
  map: google.maps.Map;
  markerLibrary: google.maps.MarkerLibrary;
}

let configured = false;

async function loadMaps() {
  if (!configured) {
    setOptions({ key: mapsKey, v: 'weekly' });
    configured = true;
  }
  return Promise.all([importLibrary('maps'), importLibrary('marker')]);
}

/** A Google map that shows pins and reports clicks. */
@Component({
  selector: 'app-map-picker',
  template: `
    @if (problem(); as text) {
      <p class="error">{{ text }}</p>
    }
    <div #host class="map"></div>
  `,
  styles: `
    .map {
      height: 26rem;
      border: var(--app-border) solid var(--app-divider);
      border-radius: var(--app-radius);
      overflow: hidden;
      isolation: isolate;
    }
  `,
})
export class MapPicker {
  readonly pins = input<Pin[]>([]);
  readonly picked = output<{ lat: number; lng: number }>();

  protected readonly problem = signal<string | null>(null);

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly ready = signal<MapParts | null>(null);
  private markers: google.maps.marker.AdvancedMarkerElement[] = [];
  private centred = false;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
    afterNextRender(() => void this.create());

    effect(() => {
      const ready = this.ready();
      const pins = this.pins();
      if (!ready) return;

      this.showPins(ready, pins);
      // Only once, so the view does not jump while the user is working
      if (!this.centred && pins.length) {
        this.centred = true;
        this.fit(ready.map, pins);
      }
    });
  }

  private async create(): Promise<void> {
    if (!mapsKey) {
      this.problem.set('The map is not set up: the Google Maps key is missing.');
      return;
    }
    try {
      const [{ Map }, markerLibrary] = await loadMaps();
      if (this.destroyed) return;

      const map = new Map(this.host().nativeElement, {
        center: fallbackCentre,
        zoom: 7,
        mapId,
        // A click on a shop or landmark picks the point, like anywhere else
        clickableIcons: false,
        streetViewControl: false,
      });
      map.addListener('click', ({ latLng }: google.maps.MapMouseEvent) => {
        if (latLng) this.picked.emit(latLng.toJSON());
      });
      this.ready.set({ map, markerLibrary });
    } catch {
      this.problem.set('Could not load the map. Check your connection and reload the page.');
    }
  }

  private showPins({ map, markerLibrary }: MapParts, pins: Pin[]): void {
    for (const old of this.markers) old.map = null;

    this.markers = pins.map((pin) => {
      const marker = new markerLibrary.AdvancedMarkerElement({
        map,
        position: { lat: pin.lat, lng: pin.lng },
        title: pin.title,
      });
      marker.append(
        new markerLibrary.PinElement({
          background: pin.color,
          borderColor: '#ffffff',
          glyphColor: '#ffffff',
          glyphText: pin.mark,
        }),
      );
      return marker;
    });
  }

  private fit(map: google.maps.Map, pins: Pin[]): void {
    if (pins.length === 1) {
      map.setCenter(pins[0]);
      map.setZoom(fitZoom);
      return;
    }
    const lats = pins.map((pin) => pin.lat);
    const lngs = pins.map((pin) => pin.lng);
    map.fitBounds(
      {
        south: Math.min(...lats),
        north: Math.max(...lats),
        west: Math.min(...lngs),
        east: Math.max(...lngs),
      },
      30,
    );
    // Places close together would otherwise fill the screen
    google.maps.event.addListenerOnce(map, 'idle', () => {
      if ((map.getZoom() ?? 0) > fitZoom) map.setZoom(fitZoom);
    });
  }
}
