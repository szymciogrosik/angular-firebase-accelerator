import {Injectable, inject} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";

@Injectable({
  providedIn: 'root'
})
export class AssetsService {
  public static BASE_PATH: string = './assets/';

  private httpClient = inject(HttpClient);

  constructor() {}

  public getResource<T = unknown>(resourcePath: string): Observable<T> {
    return this.httpClient.get<T>(AssetsService.BASE_PATH + resourcePath);
  }

}
