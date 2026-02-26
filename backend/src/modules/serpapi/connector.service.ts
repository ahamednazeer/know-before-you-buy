import { Injectable } from "@nestjs/common";
import axios from "axios";
import { SerpApiRequest } from "./request-manager.service";

@Injectable()
export class SerpApiConnectorService {
  async execute(request: SerpApiRequest): Promise<unknown> {
    const response = await axios.get(request.url, {
      params: request.params,
      timeout: request.timeout
    });

    return response.data;
  }
}
