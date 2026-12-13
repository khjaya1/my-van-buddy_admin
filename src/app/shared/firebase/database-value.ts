import { DatabaseReference, Query, onValue } from 'firebase/database';
import { Observable } from 'rxjs';

/** The live value at a database location. */
export function databaseValue(location: DatabaseReference | Query): Observable<unknown> {
  return new Observable((subscriber) =>
    onValue(
      location,
      (snapshot) => subscriber.next(snapshot.val()),
      (error) => subscriber.error(error),
    ),
  );
}
