const moment = require('moment');
const fs = require('fs');
const util = require('util');
const unlinkFile = util.promisify(fs.unlink);
const path = require('path');
const { CryptoService } = require('../../services/encryptionService');
const {
  uploadFile: uploadFileToS3,
  getFileStream,
  getFile,
} = require('../services/s3Service');
const { getConfigDetails } = require('../../services/configurationService');

const errorCodes = require('../../../utils/errorCodes');
const responseMessages = require('../../../utils/responseMessages');
const {
  createMarketContext: buildMarketContext,
} = require('../../../utils/requestUtils');
const { DATE_FORMATS, MIME_TYPES } = require('../../../utils/constants');
const {
  getReceiptUploadSizeMessage,
} = require('../../../utils/receiptUploadMessages');

function createMarketContext(req) {
  return buildMarketContext(req, { sources: ['body', 'params', 'query'] });
}

const getConfigInfo = async (campaignId, marketContext) => {
  const configDetails = await getConfigDetails(campaignId, marketContext);

  if (configDetails.recordset.length === 0) {
    return false;
  }

  const { receipt_upload_config, saltValue, receipt_upload } =
    configDetails.recordset[0];

  return {
    receipt_upload_config,
    saltValue,
    receipt_upload,
  };
};

const uploadFile = async (req, res) => {
  const marketContext = createMarketContext(req);

  try {
    const getConfig = await getConfigInfo(req.body.campaign_id, marketContext);

    if (!getConfig) {
      throw createError(
        errorCodes.Receipt_upload.GET_CONFIG_ERROR,
        'getConfigDetails',
        responseMessages[errorCodes.Receipt_upload.GET_CONFIG_ERROR],
      );
    }

    const upload_config = getConfig.receipt_upload_config;

    if (!getConfig.receipt_upload) {
      throw createError(
        errorCodes.Receipt_upload.UPLOAD_CONFIG_ERROR,
        'receiptUploadConfig',
        responseMessages[errorCodes.Receipt_upload.UPLOAD_CONFIG_ERROR],
      );
    }

    if (!req.file) {
      throw createError(
        errorCodes.Receipt_upload.UPLOAD_FILE_ERROR,
        'UploadFileError',
        responseMessages[errorCodes.Receipt_upload.UPLOAD_FILE_ERROR],
      );
    }

    const file = req.file;
    validateFile(file, upload_config);

    const encryptedFileName = new CryptoService().encryptString1(
      path.parse(file.originalname).name,
      getConfig.saltValue,
    );

    const { campaign_id } = req.body;

    const fileName = generateFileName(
      campaign_id,
      encryptedFileName,
      new Date().toISOString(),
      file.originalname,
    );

    const fileStream = await fs.createReadStream(file.path);

    const awsResponse = await uploadFileToS3(
      fileStream,
      fileName,
      upload_config.AWS_BUCKET_NAME,
      upload_config.AWS_BUCKET_REGION,
    );

    await unlinkFile(file.path);

    return res.json({
      error: false,
      error_code: errorCodes.Receipt_upload.UPLOAD_SUCCESS_ERROR,
      result: awsResponse,
      file,
      uploadDirPath: global.uploadsDirectory,
      AWSPath: `receipt-upload/uploads/${file.filename}`,
    });
  } catch (err) {
    const statusCode = err.error_code ? 400 : 500;

    return res.status(statusCode).json({
      error: true,
      error_code: err.error_code || errorCodes.Receipt_upload.SERVER_ERROR,
      message:
        responseMessages[
          err.error_code || errorCodes.Receipt_upload.SERVER_ERROR
        ],
    });
  }
};

const getfile = async (req, res) => {
  const marketContext = createMarketContext(req);

  try {
    const getConfig = await getConfigInfo(
      req.params.campaign_id,
      marketContext,
    );

    if (!getConfig) {
      throw createError(
        errorCodes.Receipt_upload.GET_CONFIG_ERROR,
        'getConfigDetails',
        responseMessages[errorCodes.Receipt_upload.GET_CONFIG_ERROR],
      );
    }

    const { AWS_BUCKET_NAME, AWS_BUCKET_REGION } =
      getConfig.receipt_upload_config;

    const key = req.params.campaign_id + '/' + req.params.key;
    const readStream = getFileStream(key, AWS_BUCKET_NAME, AWS_BUCKET_REGION);

    res.attachment(`${key}`);
    return readStream.pipe(res);
  } catch (err) {
    const statusCode = err.error_code ? 400 : 500;

    return res.status(statusCode).json({
      error: true,
      error_code: err.error_code || errorCodes.Receipt_upload.SERVER_ERROR,
      message:
        responseMessages[
          err.error_code || errorCodes.Receipt_upload.SERVER_ERROR
        ],
    });
  }
};

const viewFile = async (req, res) => {
  const marketContext = createMarketContext(req);

  try {
    const getConfig = await getConfigInfo(
      req.params.campaign_id,
      marketContext,
    );

    if (!getConfig) {
      throw createError(
        errorCodes.Receipt_upload.GET_CONFIG_ERROR,
        'getConfigDetails',
        responseMessages[errorCodes.Receipt_upload.GET_CONFIG_ERROR],
      );
    }

    const { AWS_BUCKET_NAME, AWS_BUCKET_REGION } =
      getConfig.receipt_upload_config;

    const key = req.params.campaign_id + '/' + req.params.key;
    const img = await getFile(key, AWS_BUCKET_NAME, AWS_BUCKET_REGION);

    const buf = Buffer.from(img.Body);
    const base64 = buf.toString('base64');

    const image = `<img src="data:${MIME_TYPES.JPG};base64,${base64}" />`;
    const html = `<html><body>${image}</body></html>`;

    return res.send(html);
  } catch (err) {
    return res.status(400).send(err);
  }
};

const createError = (code, type, message) => ({
  error: true,
  error_code: code,
  errorType: type,
  message,
});

const validateFile = (file, file_config) => {
  const regex = new RegExp(file_config.file_types, 'i');
  const isValidFileType = file.originalname.match(regex);
  const isValidFileSize = file.size <= file_config.file_size;

  if (!isValidFileType && !isValidFileSize) {
    throw createError(
      errorCodes.Receipt_upload.UPLOAD_FILE_TYPE_SIZE_ERROR,
      'UploadFileError',
      getReceiptUploadSizeMessage(file_config.file_size, true),
    );
  }

  if (!isValidFileType) {
    throw createError(
      errorCodes.Receipt_upload.UPLOAD_FILE_TYPE_ERROR,
      'UploadFileError',
      responseMessages[errorCodes.Receipt_upload.UPLOAD_FILE_TYPE_ERROR],
    );
  }

  if (!isValidFileSize) {
    throw createError(
      errorCodes.Receipt_upload.UPLOAD_FILE_SIZE_ERROR,
      'UploadFileError',
      getReceiptUploadSizeMessage(file_config.file_size),
    );
  }
};

const generateFileName = (
  campaign_id,
  encryptedFileName,
  utcTime,
  originalFileName,
) => {
  return `${campaign_id}/${encryptedFileName}_${moment(utcTime).format(
    DATE_FORMATS.FILE_NAME_TIMESTAMP,
  )}${path.parse(originalFileName).ext}`;
};

module.exports = {
  uploadFile,
  getfile,
  viewFile,
};
