
import {ApiResponse} from '../utils/api-response.utils.js';

const healthCheck = (req, res) => {
    try {
        res.status(200).json(new ApiResponse(true, "Server is healthy"));
    } catch (error) {
        res.status(500).json(new ApiResponse(false, "Internal Server Error"));
    }
};

export default healthCheck;