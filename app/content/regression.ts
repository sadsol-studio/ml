export type Locale = "en" | "ru";
type Translation = Record<Locale, string>;

const text = (en: string, ru: string): Translation => ({ en, ru });

type Lesson = {
  id: string;
  minutes: number;
  title: Translation;
  summary: Translation;
  body: { heading: Translation; text: Translation }[];
  code: string;
  quiz: { question: Translation; choices: Translation[]; answer: number; explanation: Translation };
};

export const course = {
  id: "linear-regression",
  title: text("Linear regression", "Линейная регрессия"),
  track: text("ML foundations", "Основы ML"),
  summary: text(
    "Build a model that learns from data. Start with a line, measure its error, and improve its predictions.",
    "Постройте модель, которая учится на данных. Начните с прямой, измерьте ошибку и улучшите предсказания.",
  ),
  lessons: [
    {
      id: "from-data-to-prediction",
      minutes: 8,
      title: text("From data to a prediction", "От данных к предсказанию"),
      summary: text("Features, targets, and a first model.", "Признаки, целевые значения и первая модель."),
      body: [
        {
          heading: text("What the model sees", "Что получает модель"),
          text: text(
            "Suppose we want to predict the time a process takes from the number of items it handles. Each observation gives us a feature x (the item count) and a target y (the measured time). At prediction time we know x and want an estimate of y.",
            "Представьте, что нужно предсказать длительность процесса по числу обрабатываемых элементов. В каждом наблюдении есть признак x (число элементов) и целевое значение y (измеренное время). При предсказании мы знаем x и хотим оценить y.",
          ),
        },
        {
          heading: text("A straight line as a model", "Прямая как модель"),
          text: text(
            "In the equation ŷ = wx + b, the weight w tells us how much the prediction changes when x increases by one. The bias b is the prediction at x = 0. Below, a model with w = 2 and b = 3 predicts 11 for an input of 4.",
            "В уравнении ŷ = wx + b вес w показывает, насколько изменится предсказание, если x увеличится на единицу. Смещение b — это предсказание при x = 0. В примере модель с w = 2 и b = 3 предсказывает 11 при входном значении 4.",
          ),
        },
      ],
      code: "def predict(x, weight=2, bias=3):\n    return weight * x + bias\n\nprint(predict(4))  # 11",
      quiz: {
        question: text("What does x represent in ŷ = wx + b?", "Что означает x в уравнении ŷ = wx + b?"),
        choices: [text("The target", "Целевое значение"), text("The feature", "Признак"), text("The bias", "Смещение")],
        answer: 1,
        explanation: text("The model takes x as input and estimates the target y.", "Модель получает x на входе и оценивает целевое значение y."),
      },
    },
    {
      id: "measure-the-error",
      minutes: 10,
      title: text("Measure the error", "Измеряем ошибку"),
      summary: text("Residuals, loss, and a baseline.", "Остатки, функция потерь и базовая модель."),
      body: [
        {
          heading: text("Residuals", "Остатки"),
          text: text(
            "A residual is the observed value minus the predicted value. Taking the mean of absolute residuals gives the mean absolute error (MAE). Squaring the residuals and averaging gives the mean squared error (MSE), which penalizes large errors more heavily.",
            "Остаток равен разности наблюдаемого и предсказанного значений. Среднее абсолютных остатков даёт среднюю абсолютную ошибку (MAE). Среднее квадратов остатков даёт среднеквадратичную ошибку (MSE), которая сильнее штрафует за большие отклонения.",
          ),
        },
        {
          heading: text("Choose a baseline", "Выбираем базовую модель"),
          text: text(
            "For MSE, a useful constant baseline predicts the average target from the training set. Evaluate both the baseline and your model on the same held-out rows.",
            "Для MSE простая базовая модель всегда предсказывает среднее целевое значение на обучающей выборке. Оценивайте базовую и линейную модели на одних и тех же отложенных наблюдениях.",
          ),
        },
      ],
      code: "actual = [3, 5, 8]\npredicted = [2, 5, 6]\nmse = sum((y - p) ** 2 for y, p in zip(actual, predicted)) / len(actual)\nprint(mse)  # 1.666...",
      quiz: {
        question: text("What is the MSE for residuals 1 and −3?", "Чему равна MSE для остатков 1 и −3?"),
        choices: [text("2", "2"), text("5", "5"), text("10", "10")],
        answer: 1,
        explanation: text("The squares are 1 and 9. Their mean is 5.", "Квадраты равны 1 и 9. Их среднее — 5."),
      },
    },
    {
      id: "fit-the-line",
      minutes: 12,
      title: text("Fit the line", "Подбираем прямую"),
      summary: text("Gradient descent and evaluation on new data.", "Градиентный спуск и проверка на новых данных."),
      body: [
        {
          heading: text("Take a step downhill", "Шаг в сторону меньшей ошибки"),
          text: text(
            "The gradient describes the local slope of the loss for each parameter. Gradient descent subtracts a fraction of that gradient from the parameters. The fraction is called the learning rate.",
            "Градиент описывает, как меняется функция потерь при изменении каждого параметра. При градиентном спуске из параметров вычитают градиент, умноженный на скорость обучения.",
          ),
        },
        {
          heading: text("Save data for evaluation", "Оставляем данные для оценки"),
          text: text(
            "Use the training set to fit parameters and a validation set to choose the learning rate. Reserve a test set for the final comparison. Review both errors and residuals to see where the line misses the pattern.",
            "Подбирайте параметры на обучающей выборке, а скорость обучения — на валидационной. Сохраните тестовую выборку для итогового сравнения. Изучите ошибку и остатки, чтобы понять, где прямая плохо описывает данные.",
          ),
        },
      ],
      code: "weight = 0.0\nfor _ in range(30):\n    gradient = 2 * (weight - 2)\n    weight -= 0.1 * gradient\nprint(round(weight, 2))  # 2.0",
      quiz: {
        question: text("What is the test set used for?", "Для чего нужна тестовая выборка?"),
        choices: [text("Fitting the weights", "Для подбора весов"), text("Choosing a learning rate", "Для выбора скорости обучения"), text("Final evaluation", "Для итоговой оценки")],
        answer: 2,
        explanation: text("Use the validation set to choose settings and the test set for the final estimate.", "Настройки выбирают на валидационной выборке, а итоговую оценку получают на тестовой."),
      },
    },
  ] satisfies Lesson[],
};

export const observations = [[1, 4], [2, 7], [3, 6], [4, 11], [5, 10], [6, 14], [7, 13], [8, 16], [9, 19], [10, 18]];
export function lessonPath(id: string) { return `/courses/${course.id}/${id}`; }
