import { describe, expect, it } from "vitest";
import { readTravelApiConfig, TravelApiConfigError } from "./config";

const env = {
  TRAVEL_API_BASE_URL: "https://travel.test/v1/",
  TRAVEL_API_ORIGIN: "example.com",
  PROPERTY_IMAGE_BASE_URL: "https://img.test/640x417/",
  PROPERTY_IMAGE_TOKEN_BASE_URL: "https://img.test/jpg/640x417",
};

describe("readTravelApiConfig", () => {
  it("reads the settings and drops trailing slashes", () => {
    expect(readTravelApiConfig(env)).toEqual({
      baseUrl: "https://travel.test/v1",
      origin: "example.com",
      images: { file: "https://img.test/640x417", token: "https://img.test/jpg/640x417" },
    });
  });

  it("names the missing or invalid variables without showing any values", () => {
    const call = () => readTravelApiConfig({ ...env, TRAVEL_API_ORIGIN: undefined, PROPERTY_IMAGE_BASE_URL: "not a url" });
    expect(call).toThrow(TravelApiConfigError);
    expect(call).toThrow(/TRAVEL_API_ORIGIN, PROPERTY_IMAGE_BASE_URL/);
    expect(call).not.toThrow(/not a url/);
  });
});