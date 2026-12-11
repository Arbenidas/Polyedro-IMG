import { Injectable } from "@angular/core";
import { ActivatedRouteSnapshot, BaseRouteReuseStrategy } from "@angular/router";

/** Route components capture brandId on creation, so a new brand needs a fresh view instance. */
@Injectable()
export class BrandRouteReuseStrategy extends BaseRouteReuseStrategy {
  override shouldReuseRoute(future: ActivatedRouteSnapshot, current: ActivatedRouteSnapshot): boolean {
    if (future.routeConfig === current.routeConfig && future.paramMap.get("brandId") !== current.paramMap.get("brandId")) return false;
    return super.shouldReuseRoute(future, current);
  }
}
