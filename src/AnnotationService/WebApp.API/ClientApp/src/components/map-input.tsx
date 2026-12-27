import L, {type LatLngTuple} from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import {MapContainer, Marker, TileLayer, useMapEvents} from 'react-leaflet';

const dresden: LatLngTuple = [51.050407, 13.737262];

// Leaflet guesses these addresses from its style sheet, which does not work with bundled files.
const icon = new L.Icon({
    ...L.Icon.Default.prototype.options,
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow
} as L.IconOptions);

type MapInputProps = {
    marker?: LatLngTuple;
    onSelect: (position: LatLngTuple) => void;
};

export function MapInput({marker, onSelect}: MapInputProps) {
    return (
        <MapContainer className="mb-3" center={dresden} zoom={13} style={{width: '100%', height: '50vh'}}>
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ClickHandler onSelect={onSelect}/>
            {marker && <Marker position={marker} icon={icon}/>}
        </MapContainer>
    );
}

function ClickHandler({onSelect}: Pick<MapInputProps, 'onSelect'>) {
    useMapEvents({
        click: ({latlng}) => {
            // The map can be moved around the world more than once.
            const {lat, lng} = latlng.wrap();
            onSelect([lat, lng]);
        }
    });
    return null;
}
