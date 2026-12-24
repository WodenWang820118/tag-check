import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { defer, from, Observable } from 'rxjs';
import { Country, City } from 'country-state-city';
import { Destination } from '../../models/destination.model';
import { doc, setDoc } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { FIREBASE_FIRESTORE } from '../../../firebase/firebase.tokens';

/** Entry in `assets/countries.json`; only the fields the app reads are typed. */
export interface CountryJsonEntry {
  name: { common: string };
}

@Injectable()
export class CountriesDataService {
  private readonly jsonUrl = 'assets/countries.json'; // Path to the JSON file
  private readonly firestore = inject(FIREBASE_FIRESTORE);

  constructor(private readonly http: HttpClient) {}

  private destinationToFirestoreObject(destination: Destination): Destination {
    return {
      country: destination.country,
      city: destination.city,
      latitude: destination.latitude,
      longitude: destination.longitude,
      description: destination.description,
      id: destination.id,
      image1: destination.image1,
      image1AuthorInfo: destination.image1AuthorInfo,
      image2: destination.image2,
      image2AuthorInfo: destination.image2AuthorInfo,
      image3: destination.image3,
      image3AuthorInfo: destination.image3AuthorInfo,
      imageBig: destination.imageBig,
      imageBigAuthorInfo: destination.imageBigAuthorInfo,
      title: destination.title,
      smallTitle: destination.smallTitle,
      price: destination.price,
      video: destination.video
    };
  }

  addDestinationToFirestore(destination: Destination) {
    return defer(() => {
      return from(
        setDoc(
          doc(this.firestore, 'destinations', destination.id),
          this.destinationToFirestoreObject(destination)
        )
      );
    });
  }

  getCountries(): Observable<CountryJsonEntry[]> {
    return this.http.get<CountryJsonEntry[]>(this.jsonUrl);
  }

  assembleAllDestinations() {
    // there are around 140,000 combinations of cities and countries
    const allDestinations: Destination[] = [];
    const countries = Country.getAllCountries();
    const cities = City.getAllCities();
    for (const city of cities) {
      for (const country of countries) {
        if (city.countryCode === country.isoCode) {
          if (!city.latitude || !city.longitude) {
            continue;
          }
          const destination: Destination = {
            country: country.name,
            city: city.name,
            latitude: Number.parseFloat(city.latitude),
            longitude: Number.parseFloat(city.longitude),
            description: '',
            id: uuidv4(),
            image1: '',
            image1AuthorInfo: '',
            image2: '',
            image2AuthorInfo: '',
            image3: '',
            image3AuthorInfo: '',
            imageBig: '',
            imageBigAuthorInfo: '',
            title: `${city.name},`,
            smallTitle: `${country.name}`,
            price: Math.floor(Math.random() * 1000) + 1000,
            video: ''
          };
          allDestinations.push(destination);
        }
      }
    }
    return allDestinations;
  }
}
