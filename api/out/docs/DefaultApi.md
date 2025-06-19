# TimerApi.DefaultApi

All URIs are relative to *http://localhost*

Method | HTTP request | Description
------------- | ------------- | -------------
[**apiTimerStartPost**](DefaultApi.md#apiTimerStartPost) | **POST** /api/timer/start | Start the timer



## apiTimerStartPost

> ApiTimerStartPost200Response apiTimerStartPost()

Start the timer

Starts the timer and returns the start time.

### Example

```javascript
import TimerApi from 'timer_api';

let apiInstance = new TimerApi.DefaultApi();
apiInstance.apiTimerStartPost((error, data, response) => {
  if (error) {
    console.error(error);
  } else {
    console.log('API called successfully. Returned data: ' + data);
  }
});
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ApiTimerStartPost200Response**](ApiTimerStartPost200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json

