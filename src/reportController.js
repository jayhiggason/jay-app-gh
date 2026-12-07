const ExcelJS = require('exceljs');
const xlsxPopulate = require('xlsx-populate');

const { fetchUsersInfo, fetchWinnersInfo } = require('../services/reportService');
const { getConfigDetails } = require('../../services/configurationService');
const { getRequirementDetails } = require('../../services/requirementService');

const errorCodes = require('../../../utils/errorCodes');
const {
  createMarketContext: buildMarketContext,
} = require('../../../utils/requestUtils');
const { convertKeysToUppercase } = require('../../../utils/dataUtils');
const responseMessages = require('../../../utils/responseMessages');
const { MARKET_TYPES, DATE_FORMATS } = require('../../../utils/constants');

function createMarketContext(req) {
  return buildMarketContext(req, { sources: ['query'] });
}

const getUsersData = async (req, res) => {
  const marketContext = createMarketContext(req);

  try {
    if (
      !req.query.campaign_id ||
      (marketContext.marketType === MARKET_TYPES.MULTI && !req.query.group_id)
    ) {
      return res.status(400).json({
        error_code: errorCodes.Report.GETUSERSDATA_ERROR,
        error: true,
        message: responseMessages[errorCodes.Report.GETUSERSDATA_ERROR],
      });
    }

    const getConfig = await getConfigDetails(
      req.query.campaign_id,
      marketContext,
    );

    let cluster_table = null;

    if (marketContext.marketType === MARKET_TYPES.MULTI) {
      const getRequirement = await getRequirementDetails(
        req.query.campaign_id,
        marketContext,
      );

      cluster_table = getRequirement.recordset[0].cluster_table;
      marketContext.cluster_table = cluster_table;
    }

    const {
      saltValue,
      receipt_upload_config,
      video_upload_config,
      report_configuration,
    } = getConfig.recordset[0];

    const { password } = report_configuration;

    const fetchSucData = await fetchUsersInfo(
      req.query.fromDate,
      req.query.toDate,
      req.query.exactDate,
      req.query.campaign_id,
      saltValue,
      receipt_upload_config,
      video_upload_config,
      cluster_table,
      marketContext,
    );

    const formattedData = convertKeysToUppercase(fetchSucData.recordset);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('User_Details');

    if (formattedData.length > 0) {
      worksheet.columns = Object.keys(formattedData[0]).map((key) => ({
        header: key,
        key,
        width: 20,
      }));
    }

    formattedData.forEach((row) => {
      worksheet.addRow(row);
    });

    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        if (cell.value instanceof Date) {
          cell.numFmt = DATE_FORMATS.EXCEL_DATE_TIME;
        }
      });
    });

    let fileName;

    if (req.query.fromDate && req.query.toDate) {
      fileName = `UsersData_${req.query.fromDate}_to_${req.query.toDate}_${fetchSucData.recordset.length}`;
    } else if (req.query.exactDate && !req.query.toDate) {
      fileName = `UsersData_${req.query.exactDate}_${fetchSucData.recordset.length}`;
    } else {
      fileName = `UsersData_${new Date().toJSON().slice(0, 10)}_${
        fetchSucData.recordset.length
      }`;
    }

    const filePath = `${global.appRoot}/reports/report/${fileName}.xlsx`;

    await workbook.xlsx.writeFile(filePath);

    await xlsxPopulate.fromFileAsync(filePath).then((workbook) => {
      return workbook.toFileAsync(filePath, {
        password,
      });
    });

    res.set(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );

    return res.download(
      `${global.appRoot}/reports/report/${fileName}.xlsx`,
      `${fileName}.xlsx`,
    );
  } catch (error) {
    return res.status(400).json(error);
  }
};

const getWinnerDetails = async (req, res) => {
  const marketContext = createMarketContext(req);

  try {
    if (
      !req.query.campaign_id ||
      (marketContext.marketType === MARKET_TYPES.MULTI && !req.query.group_id)
    ) {
      return res.status(400).json({
        error_code: errorCodes.Report.GETWINNERDATA_ERROR,
        error: true,
        message: responseMessages[errorCodes.Report.GETWINNERDATA_ERROR],
      });
    }

    const getConfig = await getConfigDetails(
      req.query.campaign_id,
      marketContext,
    );

    let cluster_table = null;

    if (marketContext.marketType === MARKET_TYPES.MULTI) {
      const getRequirement = await getRequirementDetails(
        req.query.campaign_id,
        marketContext,
      );

      cluster_table = getRequirement.recordset[0].cluster_table;
      marketContext.cluster_table = cluster_table;
    }

    const {
      saltValue,
      receipt_upload_config,
      video_upload_config,
      report_configuration,
    } = getConfig.recordset[0];

    const { password } = report_configuration;

    const fetchSucData = await fetchWinnersInfo(
      req.query.fromDate,
      req.query.toDate,
      req.query.exactDate,
      req.query.campaign_id,
      saltValue,
      receipt_upload_config,
      video_upload_config,
      cluster_table,
      marketContext,
    );

    const formattedData = convertKeysToUppercase(fetchSucData.recordset);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Winner_Details');

    if (formattedData.length > 0) {
      worksheet.columns = Object.keys(formattedData[0]).map((key) => ({
        header: key,
        key,
        width: 20,
      }));
    }

    formattedData.forEach((row) => {
      worksheet.addRow(row);
    });

    worksheet.eachRow((row) => {
      row.eachCell((cell) => {
        if (cell.value instanceof Date) {
          cell.numFmt = DATE_FORMATS.EXCEL_DATE_TIME;
        }
      });
    });

    let fileName;

    if (req.query.fromDate && req.query.toDate) {
      fileName = `WinnersData_${req.query.fromDate}_to_${req.query.toDate}_${fetchSucData.recordset.length}`;
    } else if (req.query.exactDate && !req.query.toDate) {
      fileName = `WinnersData_${req.query.exactDate}_${fetchSucData.recordset.length}`;
    } else {
      fileName = `WinnersData_${new Date().toJSON().slice(0, 10)}_${
        fetchSucData.recordset.length
      }`;
    }

    const filePath = `${global.appRoot}/reports/report/${fileName}.xlsx`;

    await workbook.xlsx.writeFile(filePath);

    await xlsxPopulate.fromFileAsync(filePath).then((workbook) => {
      return workbook.toFileAsync(filePath, {
        password,
      });
    });

    res.set(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );

    return res.download(
      `${global.appRoot}/reports/report/${fileName}.xlsx`,
      `${fileName}.xlsx`,
    );
  } catch (error) {
    if (error instanceof Error) {
      return res.status(400).json({
        error: true,
        error_code: errorCodes.Report.GETWINNERDATA_ERROR,
        message: responseMessages[errorCodes.Report.GETWINNERDATA_ERROR],
      });
    }

    return res.status(400).json(error);
  }
};

module.exports = {
  getUsersData,
  getWinnerDetails,
};
